// Shared by the admin and payment endpoints: reads the service-account key, opens Firebase, answers requests.

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { AdminError } from './logic.js'

export const STATUS = {
  unauthenticated: 401,
  'permission-denied': 403,
  'invalid-argument': 400,
  'not-found': 404,
  'failed-precondition': 409,
  'not-configured': 503,
  unavailable: 502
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

export function services() {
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

export function send(res, status, body) {
  res.status(status).setHeader('Cache-Control', 'no-store')
  res.json(body)
}


/** Proves who is calling: the Firebase login token from the Authorization header. Returns { uid, email }. */
export async function callerFrom(req, auth) {
  const header = String(req.headers.authorization || '')
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw new AdminError('unauthenticated', 'Please log in first.')
  try {
    const d = await auth.verifyIdToken(token, true) // true: refuse tokens of blocked or signed-out accounts
    return { uid: d.uid, email: d.email }
  } catch {
    throw new AdminError('unauthenticated', 'Please log in again.')
  }
}

export function bodyOf(req) {
  return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
}
