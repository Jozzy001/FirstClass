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

// The key file is JSON, but pasting it into a web form can change it (line breaks inside the
// private key, wrapping quotes, base64). Accept every form that still holds the same three fields.
export function parseKey(raw) {
  let text = String(raw || '').trim()
  if (!text) return null
  if (!text.includes('{') && /^[A-Za-z0-9+/=\s]+$/.test(text)) {
    try {
      text = Buffer.from(text, 'base64').toString('utf8').trim()
    } catch {
      /* not base64 */
    }
  }
  if (/^(['`]).*\1$/s.test(text)) text = text.slice(1, -1).trim()
  try {
    const key = JSON.parse(text)
    if (typeof key === 'string') return parseKey(key) // the whole file was pasted as one quoted string
    if (key && typeof key === 'object' && typeof key.private_key === 'string') {
      key.private_key = key.private_key.replace(/\\n/g, '\n')
      return key
    }
  } catch {
    /* fall through to field-by-field reading */
  }
  const pick = (name) => {
    const m = new RegExp('"' + name + '"\\s*:\\s*"([\\s\\S]*?)"\\s*(?:,|\\})').exec(text)
    return m ? m[1] : null
  }
  const project_id = pick('project_id')
  const client_email = pick('client_email')
  let private_key = pick('private_key')
  if (!project_id || !client_email || !private_key) return null
  private_key = private_key.replace(/\\n/g, '\n').replace(/\r/g, '')
  return { type: 'service_account', project_id, client_email, private_key }
}

function readKey() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT || ''
  if (!raw.trim()) throw new AdminError('not-configured', 'The admin tools are not switched on yet. Finish the setup guide first.')
  const key = parseKey(raw)
  if (!key) {
    const t = raw.trim()
    throw new AdminError(
      'not-configured',
      `The service-account key in Vercel could not be read (it is ${t.length} characters long and starts with "${t.slice(0, 1)}" and ends with "${t.slice(-1)}"). It should start with { and end with }. Paste the whole JSON file again.`
    )
  }
  return key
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