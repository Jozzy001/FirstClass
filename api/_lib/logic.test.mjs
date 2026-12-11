// Plain-Node tests for the admin rules, using in-memory stand-ins for Firebase.  Run: node api/_lib/logic.test.mjs
import assert from 'assert'
import * as L from './logic.js'

function make({ admins = [], users = {}, profiles = {} } = {}) {
  const docs = new Map()
  admins.forEach((a) => docs.set(`admins/${a}`, {}))
  Object.keys(profiles).forEach((u) => docs.set(`users/${u}`, { ...profiles[u] }))
  Object.keys(users).forEach((u) => { if (!docs.has(`users/${u}`)) docs.set(`users/${u}`, {}) })
  const logs = []
  const calls = []
  const db = {
    doc: (p) => ({
      get: async () => ({ exists: docs.has(p), data: () => docs.get(p) }),
      set: async (d, o) => { docs.set(p, { ...(docs.get(p) || {}), ...d }); calls.push(['set', p, d, o]) }
    }),
    collection: (c) => ({ add: async (d) => { logs.push({ c, ...d }) } })
  }
  const auth = {
    updateUser: async (uid, patch) => {
      if (!users[uid]) { const e = new Error('nf'); e.code = 'auth/user-not-found'; throw e }
      Object.assign(users[uid], patch); calls.push(['updateUser', uid, patch])
    },
    deleteUser: async (uid) => {
      if (!users[uid]) { const e = new Error('nf'); e.code = 'auth/user-not-found'; throw e }
      delete users[uid]; calls.push(['deleteUser', uid])
    },
    revokeRefreshTokens: async (uid) => calls.push(['revoke', uid])
  }
  const wipeUser = async (uid) => { docs.delete(`users/${uid}`); calls.push(['wipe', uid]) }
  return { deps: { db, auth, now: () => 'T', wipeUser }, docs, logs, calls, users }
}
const rejects = async (p, code) => {
  try { await p } catch (e) { assert.strictEqual(e.code, code, `expected ${code}, got ${e.code}: ${e.message}`); return }
  assert.fail(`expected rejection with ${code}`)
}

// ---- password reset and block (carried over from the old functions) ----
let m = make({ admins: ['boss'], users: { s1: {} } })
await rejects(L.resetPassword(m.deps, null, { uid: 's1', newPassword: 'abcdefgh' }), 'unauthenticated')
await rejects(L.resetPassword(m.deps, 's1', { uid: 's1', newPassword: 'abcdefgh' }), 'permission-denied')
await rejects(L.setDisabled(m.deps, 's1', { uid: 's1', disabled: true }), 'permission-denied')
await rejects(L.deleteAccount(m.deps, 's1', { uid: 's1', confirm: 'x' }), 'permission-denied')
await rejects(L.setPlan(m.deps, 's1', { uid: 's1', plan: 'paid' }), 'permission-denied')
assert.strictEqual(m.calls.length, 0, 'nothing may change for a non-admin')
await rejects(L.resetPassword(m.deps, 'boss', { uid: 's1', newPassword: 'short' }), 'invalid-argument')
await rejects(L.resetPassword(m.deps, 'boss', { uid: 's1', newPassword: 12345678 }), 'invalid-argument')
await rejects(L.resetPassword(m.deps, 'boss', { uid: '', newPassword: 'abcdefgh' }), 'invalid-argument')
await rejects(L.resetPassword(m.deps, 'boss', { uid: 'a/b', newPassword: 'abcdefgh' }), 'invalid-argument')
await rejects(L.resetPassword(m.deps, 'boss', { uid: 'ghost', newPassword: 'abcdefgh' }), 'not-found')
assert.deepStrictEqual(await L.resetPassword(m.deps, 'boss', { uid: 's1', newPassword: 'abcdefgh' }), { ok: true })
assert.strictEqual(m.users.s1.password, 'abcdefgh')
assert(m.calls.some((c) => c[0] === 'revoke' && c[1] === 's1'))
assert.strictEqual(m.docs.get('users/s1').mustChangePassword, true)
assert(!JSON.stringify(m.logs).includes('abcdefgh'), 'password must never reach the log')
m = make({ admins: ['boss', 'boss2'], users: { boss: {}, boss2: {}, s1: {} } })
await rejects(L.resetPassword(m.deps, 'boss', { uid: 'boss2', newPassword: 'abcdefgh' }), 'failed-precondition')
await rejects(L.setDisabled(m.deps, 'boss', { uid: 'boss', disabled: true }), 'failed-precondition')
await rejects(L.setDisabled(m.deps, 'boss', { uid: 'boss2', disabled: true }), 'failed-precondition')
await rejects(L.setDisabled(m.deps, 'boss', { uid: 's1', disabled: 'yes' }), 'invalid-argument')
await L.setDisabled(m.deps, 'boss', { uid: 's1', disabled: true })
assert.strictEqual(m.users.s1.disabled, true)
assert.strictEqual(m.docs.get('users/s1').disabled, true)
await L.setDisabled(m.deps, 'boss', { uid: 's1', disabled: false })
assert.strictEqual(m.users.s1.disabled, false)

// ---- delete account ----
m = make({ admins: ['boss', 'boss2'], users: { boss: {}, boss2: {}, s1: {}, s2: {} }, profiles: { s1: { phoneNumber: '08031234567', username: 'Ada' }, s2: { phoneNumber: '08099999999', username: 'Bayo' } } })
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 'boss', confirm: 'x' }), 'failed-precondition')
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 'boss2', confirm: 'x' }), 'failed-precondition')
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 's1' }), 'invalid-argument')            // no confirmation
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 's1', confirm: 'Bayo' }), 'invalid-argument') // wrong student
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 's1', confirm: '' }), 'invalid-argument')
assert(m.users.s1, 'still there after refused attempts')
assert.deepStrictEqual(await L.deleteAccount(m.deps, 'boss', { uid: 's1', confirm: ' ada ' }), { ok: true }) // username, any case
assert(!m.users.s1 && !m.docs.has('users/s1'), 'login and profile gone')
assert(m.users.s2 && m.docs.has('users/s2'), 'other students untouched')
const delLog = m.logs.find((l) => l.action === 'delete-account')
assert.deepStrictEqual({ t: delLog.target, n: delLog.targetName, b: delLog.by }, { t: 's1', n: 'Ada', b: 'boss' })
await L.deleteAccount(m.deps, 'boss', { uid: 's2', confirm: '08099999999' }) // phone number works too
assert(!m.users.s2)
// profile left behind with no login (half-finished earlier delete) is still cleaned up
m = make({ admins: ['boss'], users: {}, profiles: { orphan: { phoneNumber: '0801', username: 'Zed' } } })
await L.deleteAccount(m.deps, 'boss', { uid: 'orphan', confirm: 'Zed' })
assert(!m.docs.has('users/orphan'))

// An incomplete account (no phone number and no name) is confirmed by typing DELETE
m = make({ admins: ['boss'], users: {}, profiles: { ghost: { progress: {} } } })
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 'ghost', confirm: 'none' }), 'invalid-argument')
await rejects(L.deleteAccount(m.deps, 'boss', { uid: 'ghost', confirm: '' }), 'invalid-argument')
assert(m.docs.has('users/ghost'))
assert.deepStrictEqual(await L.deleteAccount(m.deps, 'boss', { uid: 'ghost', confirm: ' delete ' }), { ok: true })
assert(!m.docs.has('users/ghost'))

// ---- plan ----
m = make({ admins: ['boss'], users: { s1: {} }, profiles: { s1: { username: 'Ada' } } })
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'gold' }), 'invalid-argument')
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid' }), 'invalid-argument') // must choose paid or free upgrade
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'maybe' }), 'invalid-argument')
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'gift', days: 0 }), 'invalid-argument')
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'gift', days: 1.5 }), 'invalid-argument')
await rejects(L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'gift', days: 99999 }), 'invalid-argument')
await rejects(L.setPlan(m.deps, 'boss', { uid: 'ghost', plan: 'paid', upgradeType: 'gift' }), 'not-found')
let r = await L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'gift' })
assert.deepStrictEqual({ p: r.plan, u: r.planUntil }, { p: 'paid', u: null })
assert.strictEqual(m.docs.get('users/s1').plan, 'paid')
r = await L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'paid', upgradeType: 'purchase', days: 30 })
const left = Date.parse(r.planUntil) - Date.now()
assert(left > 29.9 * 864e5 && left < 30.1 * 864e5, '30 days from now')
r = await L.setPlan(m.deps, 'boss', { uid: 's1', plan: 'free', days: 30 })
assert.deepStrictEqual({ p: m.docs.get('users/s1').plan, u: m.docs.get('users/s1').planUntil }, { p: 'free', u: null }, 'free clears any end date')
assert.deepStrictEqual(m.logs.map((l) => l.action), ['plan-paid', 'plan-paid-30d', 'plan-free'])

// ---- claim admin ----
m = make({ users: { s1: {} } })
await rejects(L.claimAdmin(m.deps, null, 'x'), 'unauthenticated')
assert.deepStrictEqual(await L.claimAdmin(m.deps, 's1', '08031234567@firstclass.app'), { admin: false })
assert.deepStrictEqual(await L.claimAdmin(m.deps, 's1', '09121192596@evil.com'), { admin: false })
assert.deepStrictEqual(await L.claimAdmin(m.deps, 's1', '+2349121192596@firstclass.app'), { admin: false })
assert.deepStrictEqual(await L.claimAdmin(m.deps, 's1', '09121192596@firstclass.app'), { admin: true })
assert(m.docs.has('admins/s1'))
assert.deepStrictEqual(await L.claimAdmin(m.deps, 's1', 'whatever'), { admin: true }, 'already admin stays admin')
assert(Object.keys(L.ACTIONS).sort().join() === 'applyReferral,claimAdmin,deleteAccount,makePromoter,markRead,recordPayout,removePromoter,requestPromoter,resetPassword,saveBank,sendMessage,setAppConfig,setDisabled,setPlan')
console.log('admin logic: all tests passed')
