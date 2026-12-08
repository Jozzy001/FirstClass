// Run: node api/_lib/pay.test.mjs
import assert from 'assert'
import { fulfil, planConfig, quote, startPayment } from './pay.js'

const ENV = { PAYSTACK_SECRET_KEY: 'sk_test_x', SEMESTER_PRICE_NGN: '2000' }
function make({ users = {}, txs = {}, payments = {} } = {}) {
  const docs = new Map()
  for (const [k, v] of Object.entries(users)) docs.set(`users/${k}`, { ...v })
  for (const [k, v] of Object.entries(payments)) docs.set(`payments/${k}`, { ...v })
  const logs = []
  const calls = { init: [], verify: [] }
  const snap = (p) => ({ exists: docs.has(p), data: () => docs.get(p) })
  const db = {
    doc: (p) => ({ path: p, get: async () => snap(p) }),
    collection: () => ({ add: async (d) => { logs.push(d) } }),
    runTransaction: async (fn) => {
      const writes = []
      await fn({ get: async (r) => snap(r.path), set: (r, d, o) => writes.push([r.path, d, o]) })
      for (const [p, d, o] of writes) docs.set(p, o && o.merge ? { ...(docs.get(p) || {}), ...d } : d)
    }
  }
  const paystack = {
    initialize: async (payload) => { calls.init.push(payload); return { authorization_url: 'https://checkout.paystack.com/abc', reference: payload.reference } },
    verify: async (ref) => { calls.verify.push(ref); return txs[ref] === undefined ? null : txs[ref] }
  }
  return { deps: { db, paystack, env: ENV, baseUrl: 'https://x.app', clock: () => new Date('2026-12-10T10:00:00Z') }, docs, logs, calls }
}
const rejects = async (p, code) => { try { await p } catch (e) { assert.strictEqual(e.code, code, `expected ${code}, got ${e.code}: ${e.message}`); return } assert.fail('expected rejection ' + code) }
const good = (over = {}) => ({ status: 'success', currency: 'NGN', amount: 200000, channel: 'card', metadata: { app: 'firstclass', uid: 's1', days: 150, amountKobo: 200000 }, ...over })
const REF = 'fc_s1_abc_123456'

// ---- config ----
assert.deepStrictEqual(quote(ENV), { priceNgn: 2000, days: 150 })
assert.strictEqual(planConfig({ ...ENV, SEMESTER_DAYS: '120' }).days, 120)
for (const bad of [{}, { PAYSTACK_SECRET_KEY: 'k' }, { ...ENV, SEMESTER_PRICE_NGN: 'abc' }, { ...ENV, SEMESTER_PRICE_NGN: '50' }, { ...ENV, SEMESTER_PRICE_NGN: '1.5' }, { ...ENV, SEMESTER_DAYS: '0' }, { ...ENV, SEMESTER_DAYS: '9999' }]) {
  assert.throws(() => planConfig(bad), (e) => e.code === 'not-configured')
}

// ---- start ----
let m = make({ users: { s1: { email: 'ada@x.com' }, s2: {}, s3: { email: 'not an email' } } })
await rejects(startPayment(m.deps, null, 'x@y.com'), 'unauthenticated')
await rejects(startPayment(m.deps, 'ghost', '0803@firstclass.app'), 'not-found')
let r = await startPayment(m.deps, 's1', '08031234567@firstclass.app')
assert.strictEqual(r.url, 'https://checkout.paystack.com/abc')
let p = m.calls.init[0]
assert.deepStrictEqual({ e: p.email, a: p.amount, c: p.currency, cb: p.callback_url, uid: p.metadata.uid, d: p.metadata.days, k: p.metadata.amountKobo }, { e: 'ada@x.com', a: 200000, c: 'NGN', cb: 'https://x.app/payment/done', uid: 's1', d: 150, k: 200000 })
assert(/^fc_[A-Za-z0-9_.-]{8,}$/.test(r.reference) && p.reference === r.reference)
await startPayment(m.deps, 's2', '08099999999@firstclass.app'); assert.strictEqual(m.calls.init[1].email, '08099999999@firstclass.app', 'falls back to the login address')
await startPayment(m.deps, 's3', '07011112222@firstclass.app'); assert.strictEqual(m.calls.init[2].email, '07011112222@firstclass.app', 'ignores a malformed profile email')
await rejects(startPayment({ ...m.deps, env: {} }, 's1', 'a@b.co'), 'not-configured')
await rejects(startPayment({ ...m.deps, paystack: { initialize: async () => ({}) } }, 's1', 'a@b.co'), 'unavailable')
await rejects(startPayment(make({ users: { s9: {} } }).deps, 's9', 'bad'), 'failed-precondition')

// ---- fulfil ----
const T0 = '2026-12-10T10:00:00.000Z'
const plus = (iso, d) => new Date(Date.parse(iso) + d * 864e5).toISOString()
await rejects(fulfil(m.deps, 'short'), 'invalid-argument')
await rejects(fulfil(m.deps, 'has spaces in it!!'), 'invalid-argument')
await rejects(fulfil(m.deps, { $ne: 1 }), 'invalid-argument')
assert.deepStrictEqual(await fulfil(m.deps, REF), { status: 'failed' }, 'unknown reference')

m = make({ users: { s1: { username: 'Ada' } }, txs: { [REF]: good() } })
let out = await fulfil(m.deps, REF, 's1')
assert.deepStrictEqual(out, { status: 'paid', planUntil: plus(T0, 150) })
assert.strictEqual(m.docs.get('users/s1').plan, 'paid'); assert.strictEqual(m.docs.get('users/s1').planUntil, plus(T0, 150))
assert.strictEqual(m.docs.get(`payments/${REF}`).status, 'done')
assert.deepStrictEqual({ a: m.logs[0].action, t: m.logs[0].target, b: m.logs[0].by, n: m.logs[0].amountNgn }, { a: 'payment', t: 's1', b: 'paystack', n: 2000 })
// idempotent: webhook then the callback page for the same payment
out = await fulfil(m.deps, REF, 's1'); assert.strictEqual(out.status, 'paid'); assert.strictEqual(m.docs.get('users/s1').planUntil, plus(T0, 150), 'second call must not add another 150 days'); assert.strictEqual(m.logs.length, 1, 'one log line')
out = await fulfil(m.deps, REF); assert.strictEqual(m.docs.get('users/s1').planUntil, plus(T0, 150), 'webhook path too')

// someone else's reference
await rejects(fulfil(make({ users: { s1: {}, s2: {} }, txs: { [REF]: good() } }).deps, REF, 's2'), 'permission-denied')

// not real money
for (const [label, tx] of [
  ['pending', good({ status: 'ongoing' })], ['abandoned', good({ status: 'abandoned' })],
  ['wrong currency', good({ currency: 'USD' })], ['other app', good({ metadata: { app: 'other', uid: 's1', days: 150, amountKobo: 200000 } })],
  ['amount mismatch', good({ amount: 100 })], ['no metadata', good({ metadata: null })], ['bad uid', good({ metadata: { app: 'firstclass', uid: 'a/b', days: 150, amountKobo: 200000 } })],
  ['absurd days', good({ metadata: { app: 'firstclass', uid: 's1', days: 99999, amountKobo: 200000 } })], ['fractional amount', good({ amount: 200000.5 })]
]) {
  const mm = make({ users: { s1: {} }, txs: { [REF]: tx } })
  const o = await fulfil(mm.deps, REF)
  assert.notStrictEqual(o.status, 'paid', label)
  assert(!mm.docs.get('users/s1').plan, label + ': nothing unlocked')
}
assert.strictEqual((await fulfil(make({ users: { s1: {} }, txs: { [REF]: good({ status: 'ongoing' }) } }).deps, REF)).status, 'pending')
assert.strictEqual((await fulfil(make({ users: { s1: {} }, txs: { [REF]: good({ status: 'abandoned' }) } }).deps, REF)).status, 'failed')

// extending
m = make({ users: { s1: { plan: 'paid', planUntil: plus(T0, 10) } }, txs: { [REF]: good() } })
assert.strictEqual((await fulfil(m.deps, REF)).planUntil, plus(T0, 160), 'paying early adds on top of the days left')
m = make({ users: { s1: { plan: 'paid', planUntil: plus(T0, -30) } }, txs: { [REF]: good() } })
assert.strictEqual((await fulfil(m.deps, REF)).planUntil, plus(T0, 150), 'an expired plan starts from today')
m = make({ users: { s1: { plan: 'free', planUntil: plus(T0, 99) } }, txs: { [REF]: good() } })
assert.strictEqual((await fulfil(m.deps, REF)).planUntil, plus(T0, 150), 'a free student starts from today')
m = make({ users: { s1: { plan: 'paid', planUntil: null } }, txs: { [REF]: good() } })
assert.strictEqual((await fulfil(m.deps, REF)).planUntil, null, 'a plan you gave with no end date is never shortened'); assert.strictEqual(m.docs.get(`payments/${REF}`).status, 'done')
// deleted student
await rejects(fulfil(make({ users: {}, txs: { [REF]: good() } }).deps, REF), 'not-found')
// a log failure never undoes the unlock
m = make({ users: { s1: {} }, txs: { [REF]: good() } }); m.deps.db.collection = () => ({ add: async () => { throw new Error('log down') } })
assert.strictEqual((await fulfil(m.deps, REF)).status, 'paid')
console.log('payment logic: all tests passed')
