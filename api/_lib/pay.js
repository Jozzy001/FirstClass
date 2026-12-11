// Paystack payments. Kept free of Firebase and network imports so the rules can be tested with plain mocks.
//
// Money safety, in short:
//  - The price and length of a plan live only in Vercel environment variables, never in what the app sends.
//  - A payment is only believed after we ask Paystack about that exact reference ourselves (server to server).
//  - The webhook is only a nudge ("go and check this reference"); nothing in it is trusted.
//  - Each reference can unlock a student only once (checked inside a database transaction).

import { AdminError, creditFirstPayment } from './logic.js'

export const DEFAULT_DAYS = 150 // one semester, about five months
const REFERENCE = /^[A-Za-z0-9_.-]{8,100}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function planConfig(env) {
  const off = () => new AdminError('not-configured', 'Payments are not switched on yet. Please try again later.')
  const secret = String(env.PAYSTACK_SECRET_KEY || '').trim()
  if (!secret) throw off()
  const priceNgn = Number(env.SEMESTER_PRICE_NGN)
  if (!Number.isInteger(priceNgn) || priceNgn < 100 || priceNgn > 1000000) throw off()
  const days = env.SEMESTER_DAYS ? Number(env.SEMESTER_DAYS) : DEFAULT_DAYS
  if (!Number.isInteger(days) || days < 1 || days > 400) throw off()
  return { secret, priceNgn, amountKobo: priceNgn * 100, days }
}

export function quote(env) {
  const c = planConfig(env)
  return { priceNgn: c.priceNgn, days: c.days }
}

/** Create a Paystack checkout for this student. Returns { url, reference }. */
export async function startPayment({ db, paystack, env, baseUrl }, uid, tokenEmail) {
  if (!uid) throw new AdminError('unauthenticated', 'Please log in first.')
  const cfg = planConfig(env)
  const snap = await db.doc(`users/${uid}`).get()
  if (!snap.exists) throw new AdminError('not-found', 'Please finish setting up your account first.')
  const profile = snap.data() || {}
  // Paystack needs an email for the receipt: the real one if given, otherwise the login address.
  const email = EMAIL.test(String(profile.email || '')) ? profile.email : String(tokenEmail || '')
  if (!EMAIL.test(email)) throw new AdminError('failed-precondition', 'Add an email address to your account to pay.')
  const reference = `fc_${uid.slice(0, 8)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  const data = await paystack.initialize({
    email,
    amount: cfg.amountKobo,
    currency: 'NGN',
    reference,
    callback_url: `${baseUrl}/payment/done`,
    metadata: { app: 'firstclass', uid, days: cfg.days, amountKobo: cfg.amountKobo, plan: 'semester' }
  })
  if (!data || typeof data.authorization_url !== 'string' || !data.authorization_url.startsWith('https://')) {
    throw new AdminError('unavailable', 'Could not start the payment. Please try again.')
  }
  return { url: data.authorization_url, reference }
}

/**
 * Check a payment with Paystack and, if it is real, unlock the student. Safe to call any number of times
 * for the same reference. `expectUid` (when given) must match the student the payment was made for.
 * Returns { status: 'paid' | 'pending' | 'failed', planUntil? }.
 */
export async function fulfil({ db, paystack, clock = () => new Date() }, reference, expectUid) {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) throw new AdminError('invalid-argument', 'That payment reference is not valid.')
  const tx = await paystack.verify(reference)
  if (!tx) return { status: 'failed' }
  if (tx.status !== 'success') return { status: ['abandoned', 'failed', 'reversed'].includes(tx.status) ? 'failed' : 'pending' }

  const md = tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}
  const days = Number(md.days)
  const valid =
    tx.currency === 'NGN' &&
    md.app === 'firstclass' &&
    typeof md.uid === 'string' && md.uid && !md.uid.includes('/') &&
    Number.isInteger(tx.amount) && tx.amount > 0 && tx.amount === Number(md.amountKobo) &&
    Number.isInteger(days) && days >= 1 && days <= 400
  if (!valid) return { status: 'failed' }
  if (expectUid && md.uid !== expectUid) throw new AdminError('permission-denied', 'This payment belongs to another account.')

  const payRef = db.doc(`payments/${reference}`)
  const userRef = db.doc(`users/${md.uid}`)
  let result
  await db.runTransaction(async (t) => {
    const [pay, user] = await Promise.all([t.get(payRef), t.get(userRef)])
    if (pay.exists && pay.data().status === 'done') {
      result = { status: 'paid', planUntil: pay.data().planUntil ?? null, already: true }
      return
    }
    if (!user.exists) throw new AdminError('not-found', 'No such student.')
    const cur = user.data() || {}
    const nowD = clock()
    let planUntil
    if (cur.plan === 'paid' && !cur.planUntil) {
      planUntil = null // already paid with no end date: never shorten it
    } else {
      const curEnd = cur.plan === 'paid' && cur.planUntil ? Date.parse(cur.planUntil) : 0
      const base = Math.max(nowD.getTime(), Number.isFinite(curEnd) ? curEnd : 0)
      planUntil = new Date(base + days * 864e5).toISOString()
    }
    t.set(payRef, { uid: md.uid, amountKobo: tx.amount, days, status: 'done', paidAt: nowD.toISOString(), planUntil, channel: tx.channel || null })
    t.set(userRef, { plan: 'paid', planUntil, planSetAt: nowD.toISOString() }, { merge: true })
    result = { status: 'paid', planUntil, already: false, uid: md.uid, amountKobo: tx.amount, paidAt: nowD }
  })
  if (result && !result.already) {
    try {
      await db.collection('adminLog').add({ action: 'payment', target: result.uid, by: 'paystack', amountNgn: result.amountKobo / 100, at: result.paidAt })
    } catch {
      /* the unlock already happened; a missing log line must not undo it */
    }
  }
  // The student's promoter (if any) earns their commission on this first real payment. Idempotent, and retried on
  // every later call for the same reference, so one failed attempt can never lose it.
  try {
    await creditFirstPayment(db, md.uid, reference, clock().toISOString())
  } catch {
    /* the unlock already happened; the commission is retried the next time this reference is checked */
  }
  return { status: result.status, planUntil: result.planUntil }
}
