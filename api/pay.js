// Student payments: POST /api/pay  { action: 'quote' | 'start' | 'verify', reference? }
// Needs these Vercel environment variables: PAYSTACK_SECRET_KEY, SEMESTER_PRICE_NGN (and optionally SEMESTER_DAYS, APP_URL).

import { AdminError } from './_lib/logic.js'
import { bodyOf, callerFrom, send, services, STATUS } from './_lib/firebase.js'
import { fulfil, quote, startPayment } from './_lib/pay.js'

const PAYSTACK = 'https://api.paystack.co'

export function paystackClient(secret) {
  const headers = { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' }
  const unavailable = () => new AdminError('unavailable', 'The payment service is not answering. Please try again.')
  return {
    async initialize(payload) {
      let r
      try {
        r = await fetch(`${PAYSTACK}/transaction/initialize`, { method: 'POST', headers, body: JSON.stringify(payload) })
      } catch {
        throw unavailable()
      }
      const j = await r.json().catch(() => null)
      if (!r.ok || !j || !j.status) throw unavailable()
      return j.data
    },
    async verify(reference) {
      let r
      try {
        r = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(reference)}`, { headers })
      } catch {
        throw unavailable()
      }
      if (r.status === 404) return null
      const j = await r.json().catch(() => null)
      if (!r.ok || !j || !j.status) throw unavailable()
      return j.data
    }
  }
}

export function baseUrlOf(req, env = process.env) {
  const fromEnv = String(env.APP_URL || '').trim().replace(/\/+$/, '')
  if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(fromEnv)) return fromEnv
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  return /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `https://${host}` : 'https://first-class-lovat.vercel.app'
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'Use POST.' } })
  try {
    if (!String(req.headers.authorization || '').startsWith('Bearer ')) throw new AdminError('unauthenticated', 'Please log in first.')
    const body = bodyOf(req)
    if (!['quote', 'start', 'verify'].includes(body.action)) throw new AdminError('invalid-argument', 'Unknown action.')
    const env = process.env
    const base = services()
    const me = await callerFrom(req, base.auth)
    if (body.action === 'quote') return send(res, 200, quote(env))
    const deps = { ...base, env, paystack: paystackClient(String(env.PAYSTACK_SECRET_KEY || '').trim()), baseUrl: baseUrlOf(req) }
    if (body.action === 'start') return send(res, 200, await startPayment(deps, me.uid, me.email))
    return send(res, 200, await fulfil(deps, body.reference, me.uid))
  } catch (e) {
    if (e instanceof AdminError) return send(res, STATUS[e.code] || 400, { error: { code: e.code, message: e.message } })
    console.error('payment failed', e)
    return send(res, 500, { error: { code: 'internal', message: 'Something went wrong. Please try again.' } })
  }
}
