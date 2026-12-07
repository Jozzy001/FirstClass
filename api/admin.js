// Vercel serverless endpoint for every admin action: POST /api/admin  { action, ...fields }
// The caller proves who they are with their Firebase login token (Authorization: Bearer ...).
// The service-account key lives only in the Vercel environment variable FIREBASE_SERVICE_ACCOUNT.

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { ACTIONS, AdminError } from './_lib/logic.js'

const STATUS = {
  unauthenticated: 401,
  'permission-denied': 403,
  'invalid-argument': 400,
  'not-found': 404,
  'failed-precondition': 409,
  'not-configured': 503
}

function readKey() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT || '').trim()
  if (!raw) throw new AdminError('not-configured', 'The admin tools are not switched on yet. Finish the setup guide first.')
  try {
    const text = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')
    const key = JSON.parse(text)
    if (typeof key.private_key === 'string') key.private_key = key.private_key.replace(/\\n/g, '\n')
    return key
  } catch {
    throw new AdminError('not-configured', 'The service-account key in Vercel could not be read. Paste the whole JSON file again.')
  }
}

function services() {
  if (!getApps().length) initializeApp({ credential: cert(readKey()) })
  const db = getFirestore()
  const auth = getAuth()
  return {
    db,
    auth,
    now: () => FieldValue.serverTimestamp(),
    wipeUser: (uid) => db.recursiveDelete(db.doc(`users/${uid}`))
  }
}

function send(res, status, body) {
  res.status(status).setHeader('Cache-Control', 'no-store')
  res.json(body)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'Use POST.' } })
  try {
    const header = String(req.headers.authorization || '')
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) throw new AdminError('unauthenticated', 'Please log in first.')
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const run = typeof body.action === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, body.action) ? ACTIONS[body.action] : null
    if (!run) throw new AdminError('invalid-argument', 'Unknown action.')

    const deps = services()
    let decoded
    try {
      decoded = await deps.auth.verifyIdToken(token, true) // true: refuse tokens of blocked or signed-out accounts
    } catch {
      throw new AdminError('unauthenticated', 'Please log in again.')
    }
    const result = await run(deps, decoded.uid, body, decoded.email)
    return send(res, 200, result)
  } catch (e) {
    if (e instanceof AdminError) return send(res, STATUS[e.code] || 400, { error: { code: e.code, message: e.message } })
    console.error('admin action failed', e)
    return send(res, 500, { error: { code: 'internal', message: 'Something went wrong. Please try again.' } })
  }
}
