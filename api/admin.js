// Vercel serverless endpoint for every admin action: POST /api/admin  { action, ...fields }
// The caller proves who they are with their Firebase login token (Authorization: Bearer ...).
// The service-account key lives only in the Vercel environment variable FIREBASE_SERVICE_ACCOUNT.

import { ACTIONS, AdminError } from './_lib/logic.js'
import { bodyOf, callerFrom, send, services, STATUS } from './_lib/firebase.js'

export { parseKey } from './_lib/firebase.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'Use POST.' } })
  try {
    if (!String(req.headers.authorization || '').startsWith('Bearer ')) throw new AdminError('unauthenticated', 'Please log in first.')
    const body = bodyOf(req)
    const run = typeof body.action === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, body.action) ? ACTIONS[body.action] : null
    if (!run) throw new AdminError('invalid-argument', 'Unknown action.')
    const deps = services()
    const me = await callerFrom(req, deps.auth)
    return send(res, 200, await run(deps, me.uid, body, me.email))
  } catch (e) {
    if (e instanceof AdminError) return send(res, STATUS[e.code] || 400, { error: { code: e.code, message: e.message } })
    console.error('admin action failed', e)
    return send(res, 500, { error: { code: 'internal', message: 'Something went wrong. Please try again.' } })
  }
}
