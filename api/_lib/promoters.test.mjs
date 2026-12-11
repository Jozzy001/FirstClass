// Run: node api/_lib/promoters.test.mjs   Tests for promoters, referrals, payouts, commission and messages.
import assert from 'assert'
import * as L from './logic.js'
import { fulfil } from './pay.js'

function make({ admins = ['boss'], users = {} } = {}) {
  const docs = new Map()
  admins.forEach((a) => docs.set(`admins/${a}`, {}))
  for (const [u, v] of Object.entries(users)) docs.set(`users/${u}`, { createdAt: new Date().toISOString(), ...v })
  let n = 0
  const snap = (p) => ({ exists: docs.has(p), data: () => docs.get(p) })
  const query = (col, filters = []) => ({
    where: (f, op, v) => query(col, [...filters, [f, op, v]]),
    get: async () => ({
      docs: [...docs.entries()]
        .filter(([p]) => p.startsWith(col + '/') && !p.slice(col.length + 1).includes('/'))
        .filter(([, d]) => filters.every(([f, , v]) => d[f] === v))
        .map(([p, d]) => ({ id: p.split('/').pop(), data: () => d }))
    }),
    add: async (d) => { docs.set(`${col}/auto${++n}`, d) }
  })
  const db = {
    doc: (p) => ({ path: p, get: async () => snap(p), set: async (d, o) => { docs.set(p, o && o.merge ? { ...(docs.get(p) || {}), ...d } : d) } }),
    collection: (c) => query(c),
    runTransaction: async (fn) => {
      const writes = []
      await fn({ get: async (r) => snap(r.path), set: (r, d, o) => writes.push([r.path, d, o]) })
      for (const [p, d, o] of writes) docs.set(p, o && o.merge ? { ...(docs.get(p) || {}), ...d } : d)
    }
  }
  const msgs = (uid) => [...docs.entries()].filter(([p]) => p.startsWith(`threads/${uid}/messages/`)).map(([, d]) => d)
  return { deps: { db, now: () => 'T' }, docs, msgs, db }
}
const rejects = async (p, code) => { try { await p } catch (e) { assert.strictEqual(e.code, code, `expected ${code}, got ${e.code}: ${e.message}`); return } assert.fail('expected rejection ' + code) }

// ---- codes ----
const c1 = L.makeCode('Ada Obi')
assert(/^[A-HJ-NP-Z2-9]{6}$/.test(c1) && c1.startsWith('ADA'), c1)
assert(/^[A-HJ-NP-Z2-9]{6}$/.test(L.makeCode('12 😀')))
assert.strictEqual(L.cleanCode(' ada-7 '), null) // too short
assert.strictEqual(L.cleanCode(' ada-7k2 '), 'ADA7K2') // spaces and dashes are ignored
assert.strictEqual(L.cleanCode('ada7k2'), 'ADA7K2')
assert.strictEqual(L.cleanCode('AD0O1I'), null) // look-alikes are not in the alphabet

// ---- make / remove promoter ----
let m = make({ users: { p1: { username: 'Chidi Okeke' }, s1: { username: 'Ada' } } })
await rejects(L.makePromoter(m.deps, 's1', { uid: 'p1' }), 'permission-denied')
await rejects(L.makePromoter(m.deps, 'boss', { uid: 'ghost' }), 'not-found')
let r = await L.makePromoter(m.deps, 'boss', { uid: 'p1' })
assert(/^CHD[A-HJ-NP-Z2-9]{3}$/.test(r.code))
const code = r.code
assert.strictEqual(m.docs.get('promoters/p1').active, true)
assert.strictEqual(m.docs.get('promoters/p1').bank, null)
assert.deepStrictEqual(m.docs.get(`promoterCodes/${code}`), { uid: 'p1', active: true })
assert(m.msgs('p1')[0].text.includes(code), 'welcome message to the new promoter')
await rejects(L.makePromoter(m.deps, 'boss', { uid: 'p1' }), 'failed-precondition')
assert.strictEqual((await L.previewReferral(m.deps, code.toLowerCase())).name, 'Chidi')
assert.strictEqual((await L.previewReferral(m.deps, 'ZZZZZZ')).valid, false)
assert.strictEqual((await L.previewReferral(m.deps, 'nope')).valid, false)

// ---- referral ----
await rejects(L.applyReferral(m.deps, null, { code }), 'unauthenticated')
await rejects(L.applyReferral(m.deps, 's1', { code: 'abc' }), 'invalid-argument')
await rejects(L.applyReferral(m.deps, 's1', { code: 'ZZZZZZ' }), 'not-found')
await rejects(L.applyReferral(m.deps, 'p1', { code }), 'failed-precondition') // own code
await rejects(L.applyReferral(m.deps, 'ghost', { code }), 'not-found')
r = await L.applyReferral(m.deps, 's1', { code })
assert.strictEqual(r.name, 'Chidi')
assert.strictEqual(m.docs.get('users/s1').referredBy, 'p1')
let ref = m.docs.get('referrals/s1')
assert.deepStrictEqual({ p: ref.promoterUid, n: ref.studentName, paid: ref.paid }, { p: 'p1', n: 'Ada', paid: false })
assert(!('phoneNumber' in ref), 'promoters never get phone numbers')
await rejects(L.applyReferral(m.deps, 's1', { code }), 'failed-precondition') // only once
m = make({ users: { p1: { username: 'Chidi' }, old: { username: 'Old', createdAt: new Date(Date.now() - 25 * 3600e3).toISOString() }, rich: { username: 'Rich', plan: 'paid' } } })
const code2 = (await L.makePromoter(m.deps, 'boss', { uid: 'p1' })).code
await rejects(L.applyReferral(m.deps, 'old', { code: code2 }), 'failed-precondition') // older than 24h
await rejects(L.applyReferral(m.deps, 'rich', { code: code2 }), 'failed-precondition') // already paid

// ---- removed promoter's code stops working but history stays; coming back keeps the code ----
m = make({ users: { p1: { username: 'Chidi' }, s1: { username: 'Ada' }, s2: { username: 'Bola' } } })
const cd = (await L.makePromoter(m.deps, 'boss', { uid: 'p1' })).code
await L.applyReferral(m.deps, 's1', { code: cd })
await rejects(L.removePromoter(m.deps, 's1', { uid: 'p1' }), 'permission-denied')
await rejects(L.removePromoter(m.deps, 'boss', { uid: 's2' }), 'not-found')
await L.removePromoter(m.deps, 'boss', { uid: 'p1' })
await rejects(L.applyReferral(m.deps, 's2', { code: cd }), 'not-found')
assert.strictEqual((await L.previewReferral(m.deps, cd)).valid, false)
assert(m.docs.has('referrals/s1'), 'history stays')
assert.strictEqual((await L.makePromoter(m.deps, 'boss', { uid: 'p1' })).code, cd)
assert.strictEqual((await L.applyReferral(m.deps, 's2', { code: cd })).ok, true)

// ---- commission: first real payment only ----
m = make({ users: { p1: { username: 'Chidi' }, s1: { username: 'Ada', email: 'a@b.co' }, s2: { username: 'Bola' }, s3: { username: 'Cy' } } })
const cp = (await L.makePromoter(m.deps, 'boss', { uid: 'p1' })).code
for (const s of ['s1', 's2', 's3']) await L.applyReferral(m.deps, s, { code: cp })
// a gift earns nothing
await L.setPlan(m.deps, 'boss', { uid: 's2', plan: 'paid', upgradeType: 'gift' })
assert.strictEqual(m.docs.get('referrals/s2').paid, false)
// an admin paid upgrade earns once
await L.setPlan(m.deps, 'boss', { uid: 's3', plan: 'paid', upgradeType: 'purchase', days: 150 })
assert.deepStrictEqual({ paid: m.docs.get('referrals/s3').paid, c: m.docs.get('referrals/s3').commission }, { paid: true, c: 500 })
await L.setPlan(m.deps, 'boss', { uid: 's3', plan: 'paid', upgradeType: 'purchase', days: 150 }) // renewal
assert.strictEqual((await L.promoterBalance(m.db, 'p1')).earned, 500, 'second payment does not pay again')
// a Paystack payment earns, and checking the same reference again does not pay twice
const tx = { status: 'success', currency: 'NGN', amount: 250000, channel: 'card', metadata: { app: 'firstclass', uid: 's1', days: 150, amountKobo: 250000 } }
const paystack = { verify: async () => tx }
const pay = () => fulfil({ db: m.db, paystack, clock: () => new Date('2026-12-11T10:00:00Z') }, 'fc_s1_abc_123456')
assert.strictEqual((await pay()).status, 'paid')
assert.strictEqual(m.docs.get('referrals/s1').commission, 500)
await pay(); await pay()
assert.deepStrictEqual(await L.promoterBalance(m.db, 'p1'), { earned: 1000, paidOut: 0, outstanding: 1000 })
// a student without a promoter is unaffected
assert.deepStrictEqual(await L.creditFirstPayment(m.db, 'nobody', 'x', 'T'), { credited: false })

// ---- rate setting is used, and old commissions keep the rate they were earned at ----
await L.setAppConfig(m.deps, 'boss', { promoterRate: 700 })
m.docs.set('users/s4', { username: 'Dee', createdAt: new Date().toISOString() })
await L.applyReferral(m.deps, 's4', { code: cp })
await L.setPlan(m.deps, 'boss', { uid: 's4', plan: 'paid', upgradeType: 'purchase' })
assert.strictEqual(m.docs.get('referrals/s4').commission, 700)
assert.strictEqual(m.docs.get('referrals/s1').commission, 500)
await rejects(L.setAppConfig(m.deps, 'boss', { promoterRate: 10 }), 'invalid-argument')
await rejects(L.setAppConfig(m.deps, 'boss', { promoterRate: 500.5 }), 'invalid-argument')

// ---- payouts ----
let bal = await L.promoterBalance(m.db, 'p1')
assert.strictEqual(bal.outstanding, 1700)
await rejects(L.recordPayout(m.deps, 's1', { uid: 'p1', amount: 100 }), 'permission-denied')
await rejects(L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 0 }), 'invalid-argument')
await rejects(L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 10.5 }), 'invalid-argument')
await rejects(L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 1701 }), 'failed-precondition')
await rejects(L.recordPayout(m.deps, 'boss', { uid: 's1', amount: 100 }), 'not-found')
await L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 1000, note: 'transfer' })
assert.deepStrictEqual(await L.promoterBalance(m.db, 'p1'), { earned: 1700, paidOut: 1000, outstanding: 700 })
await rejects(L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 701 }), 'failed-precondition')
await L.recordPayout(m.deps, 'boss', { uid: 'p1', amount: 700 })
assert.strictEqual((await L.promoterBalance(m.db, 'p1')).outstanding, 0)

// ---- bank details ----
await rejects(L.saveBank(m.deps, 's1', { bankName: 'GTB', accountName: 'Ada', accountNumber: '0123456789' }), 'permission-denied')
await rejects(L.saveBank(m.deps, 'p1', { bankName: 'GTB', accountName: 'Chidi Okeke', accountNumber: '12345' }), 'invalid-argument')
await rejects(L.saveBank(m.deps, 'p1', { bankName: '', accountName: 'Chidi Okeke', accountNumber: '0123456789' }), 'invalid-argument')
await L.saveBank(m.deps, 'p1', { bankName: 'GTBank', accountName: 'Chidi Okeke', accountNumber: '0123 456 789' })
assert.strictEqual(m.docs.get('promoters/p1').bank.accountNumber, '0123456789')

// ---- messages ----
m = make({ users: { p1: { username: 'Chidi' }, s1: { username: 'Ada' }, s2: { username: 'Bola' } } })
await rejects(L.sendMessage(m.deps, null, { text: 'hi' }), 'unauthenticated')
await rejects(L.sendMessage(m.deps, 's1', { text: '   ' }), 'invalid-argument')
await rejects(L.sendMessage(m.deps, 's1', { text: 'x'.repeat(1001) }), 'invalid-argument')
await L.sendMessage(m.deps, 's1', { text: 'Hello admin', uid: 's2' }) // the uid is ignored for students
assert.strictEqual(m.msgs('s1').length, 1)
assert.strictEqual(m.msgs('s2').length, 0, 'a student cannot write into anyone else\'s conversation')
let th = m.docs.get('threads/s1')
assert.deepStrictEqual({ a: th.unreadForAdmin, s: th.unreadForStudent, f: th.lastFrom }, { a: true, s: false, f: 'student' })
await rejects(L.sendMessage(m.deps, 's1', { text: 'again' }), 'failed-precondition') // 2-second spacing
await rejects(L.sendMessage(m.deps, 'boss', { text: 'reply' }), 'invalid-argument') // an admin must name a student
await rejects(L.sendMessage(m.deps, 'boss', { uid: 'ghost', text: 'reply' }), 'not-found')
await L.sendMessage(m.deps, 'boss', { uid: 's1', text: 'Hi Ada' })
th = m.docs.get('threads/s1')
assert.deepStrictEqual({ a: th.unreadForAdmin, s: th.unreadForStudent, f: th.lastFrom }, { a: false, s: true, f: 'admin' })
await L.markRead(m.deps, 's1', {})
assert.strictEqual(m.docs.get('threads/s1').unreadForStudent, false)
await L.sendMessage(make().deps, 'boss', { uid: 'x', text: 'y' }).catch(() => {})
m.docs.get('threads/s1').lastStudentMs = 0
await L.sendMessage(m.deps, 's1', { text: 'thanks' })
assert.strictEqual(m.docs.get('threads/s1').unreadForAdmin, true)
await L.markRead(m.deps, 'boss', { uid: 's1' })
assert.strictEqual(m.docs.get('threads/s1').unreadForAdmin, false)
await L.markRead(m.deps, 's2', { uid: 's1' }) // a student cannot touch someone else's conversation
assert.strictEqual(m.docs.get('threads/s1').unreadForStudent, false)
await L.markRead(m.deps, 'boss', { uid: 'nobody' }) // no thread: quietly fine
// daily cap
m.docs.get('threads/s1').lastStudentMs = 0
m.docs.get('threads/s1').studentDay = new Date().toISOString().slice(0, 10)
m.docs.get('threads/s1').studentDayCount = 40
await rejects(L.sendMessage(m.deps, 's1', { text: 'one more' }), 'failed-precondition')

// ---- promoter requests ----
m = make({ users: { s1: { username: 'Ada' } } })
await rejects(L.requestPromoter(m.deps, null), 'unauthenticated')
await L.requestPromoter(m.deps, 's1')
assert.strictEqual(m.msgs('s1')[0].kind, 'promoter-request')
assert.strictEqual(m.docs.get('threads/s1').promoterRequest, true)
assert.strictEqual((await L.requestPromoter(m.deps, 's1')).already, true)
assert.strictEqual(m.msgs('s1').length, 1, 'asking twice does not spam the inbox')
await L.makePromoter(m.deps, 'boss', { uid: 's1' })
assert.strictEqual(m.docs.get('threads/s1').promoterRequest, false, 'request cleared once approved')
await rejects(L.requestPromoter(m.deps, 's1'), 'failed-precondition')

console.log('promoter, referral, payout and message logic: all tests passed')
