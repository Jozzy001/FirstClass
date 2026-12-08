// Paystack calls this after a payment: POST /api/paystack-webhook
// Nothing in the request is trusted. It is only a nudge: we take the payment reference and ask Paystack ourselves
// (server to server, with our secret key) whether it really succeeded. That makes a forged request harmless.

import { AdminError } from './_lib/logic.js'
import { bodyOf, send, services, STATUS } from './_lib/firebase.js'
import { fulfil } from './_lib/pay.js'
import { paystackClient } from './pay.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'Use POST.' } })
  try {
    const body = bodyOf(req)
    const reference = body && body.data && body.data.reference
    if (!body || body.event !== 'charge.success' || typeof reference !== 'string') return send(res, 200, { ok: true, ignored: true })
    const env = process.env
    const secret = String(env.PAYSTACK_SECRET_KEY || '').trim()
    if (!secret) throw new AdminError('not-configured', 'Payments are not switched on yet.')
    const out = await fulfil({ ...services(), paystack: paystackClient(secret) }, reference)
    return send(res, 200, { ok: true, status: out.status })
  } catch (e) {
    // An answer other than 200 makes Paystack try again later, which is what we want for temporary problems.
    if (e instanceof AdminError && e.code === 'invalid-argument') return send(res, 200, { ok: true, ignored: true })
    if (e instanceof AdminError) return send(res, STATUS[e.code] || 500, { error: { code: e.code, message: e.message } })
    console.error('webhook failed', e)
    return send(res, 500, { error: { code: 'internal', message: 'try again' } })
  }
}
