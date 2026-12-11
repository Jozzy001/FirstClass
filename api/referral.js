// Public check used on the sign-up page: POST /api/referral  { code }  ->  { valid, name? }
// It needs no login (the student has no account yet) and only ever returns the promoter's first name.

import { bodyOf, send, services } from './_lib/firebase.js'
import { previewReferral } from './_lib/logic.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'Use POST.' } })
  try {
    const body = bodyOf(req)
    return send(res, 200, await previewReferral(services(), body && body.code))
  } catch (e) {
    console.error('referral check failed', e)
    return send(res, 200, { valid: false, unavailable: true })
  }
}
