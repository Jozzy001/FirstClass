// Admin actions. Kept free of Firebase imports so the rules can be tested with plain mocks.
// Every action first proves the caller is an admin, and writes a line to the admin log.

import ADMIN_PHONES from './adminPhones.js'

export const MIN_PASSWORD = 8
export const MAX_PASSWORD = 64
export const MAX_PLAN_DAYS = 3650

export class AdminError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code // 'unauthenticated' | 'permission-denied' | 'invalid-argument' | 'not-found' | 'failed-precondition'
  }
}

export async function isAdmin(db, uid) {
  if (!uid) return false
  const snap = await db.doc(`admins/${uid}`).get()
  return snap.exists
}

async function requireAdmin(db, callerUid) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  if (!(await isAdmin(db, callerUid))) throw new AdminError('permission-denied', 'This action is for FirstClass admins only.')
}

function requireTarget(data) {
  const uid = data && data.uid
  if (typeof uid !== 'string' || !uid || uid.length > 128 || uid.includes('/')) {
    throw new AdminError('invalid-argument', 'Missing or invalid student.')
  }
  return uid
}

async function log(db, entry, now) {
  await db.collection('adminLog').add({ ...entry, at: now() })
}

const notFoundToAdminError = (e) => {
  if (e && e.code === 'auth/user-not-found') throw new AdminError('not-found', 'No such student.')
  throw e
}

/** Set a temporary password. The student is told to change it at their next visit. */
export async function resetPassword({ db, auth, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  const pw = data.newPassword
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD || pw.length > MAX_PASSWORD) {
    throw new AdminError('invalid-argument', `The temporary password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`)
  }
  if (await isAdmin(db, uid)) throw new AdminError('failed-precondition', 'An admin account cannot be reset from here.')
  try {
    await auth.updateUser(uid, { password: pw })
  } catch (e) {
    notFoundToAdminError(e)
  }
  await auth.revokeRefreshTokens(uid) // signs the student out of any device still logged in
  await db.doc(`users/${uid}`).set({ mustChangePassword: true }, { merge: true })
  await log(db, { action: 'reset-password', target: uid, by: callerUid }, now) // the password itself is never logged
  return { ok: true }
}

/** Block or unblock an account. */
export async function setDisabled({ db, auth, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  if (typeof data.disabled !== 'boolean') throw new AdminError('invalid-argument', 'Say whether to block or unblock.')
  if (uid === callerUid) throw new AdminError('failed-precondition', 'You cannot block your own account.')
  if (await isAdmin(db, uid)) throw new AdminError('failed-precondition', 'An admin account cannot be blocked from here.')
  try {
    await auth.updateUser(uid, { disabled: data.disabled })
  } catch (e) {
    notFoundToAdminError(e)
  }
  if (data.disabled) await auth.revokeRefreshTokens(uid)
  await db.doc(`users/${uid}`).set({ disabled: data.disabled }, { merge: true })
  await log(db, { action: data.disabled ? 'block' : 'unblock', target: uid, by: callerUid }, now)
  return { ok: true }
}

/**
 * Delete a student's account for good: their login, their profile and everything saved with it.
 * The phone number becomes free, so the same person can sign up again from scratch.
 * `confirm` must repeat the student's phone number or username exactly, a guard against a wrong click.
 */
export async function deleteAccount({ db, auth, now, wipeUser }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  if (uid === callerUid) throw new AdminError('failed-precondition', 'You cannot delete your own account.')
  if (await isAdmin(db, uid)) throw new AdminError('failed-precondition', 'An admin account cannot be deleted from here.')
  const snap = await db.doc(`users/${uid}`).get()
  const profile = (snap.exists && snap.data && snap.data()) || {}
  const phone = String(profile.phoneNumber || '')
  const name = String(profile.username || '')
  const typed = typeof data.confirm === 'string' ? data.confirm.trim() : ''
  if (!typed || (typed !== phone && typed.toLowerCase() !== name.toLowerCase())) {
    throw new AdminError('invalid-argument', 'The confirmation did not match this student.')
  }
  try {
    await auth.deleteUser(uid) // also ends every session
  } catch (e) {
    if (!(e && e.code === 'auth/user-not-found')) throw e // a profile with no login is still cleaned up below
  }
  await wipeUser(uid)
  await log(db, { action: 'delete-account', target: uid, targetName: name || phone || uid, by: callerUid }, now)
  return { ok: true }
}

/**
 * Move a student between the free and paid plan, no payment involved.
 * `days` limits a paid plan (it drops back to free by itself); leave it out for no end date.
 */
export async function setPlan({ db, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  const plan = data && data.plan
  if (plan !== 'free' && plan !== 'paid') throw new AdminError('invalid-argument', 'Choose free or paid.')
  let days = null
  if (plan === 'paid' && data.days != null) {
    days = data.days
    if (!Number.isInteger(days) || days < 1 || days > MAX_PLAN_DAYS) {
      throw new AdminError('invalid-argument', `Days must be a whole number from 1 to ${MAX_PLAN_DAYS}.`)
    }
  }
  const snap = await db.doc(`users/${uid}`).get()
  if (!snap.exists) throw new AdminError('not-found', 'No such student.')
  const planUntil = days ? new Date(Date.now() + days * 864e5).toISOString() : null
  await db.doc(`users/${uid}`).set({ plan, planUntil, planSetAt: new Date().toISOString() }, { merge: true })
  await log(db, { action: plan === 'paid' ? (days ? `plan-paid-${days}d` : 'plan-paid') : 'plan-free', target: uid, by: callerUid }, now)
  return { ok: true, plan, planUntil }
}

/**
 * Called after login. If this account was registered with one of the listed admin numbers,
 * make it an admin. Anyone else simply gets { admin: false }.
 * The phone number is read from the verified login token, never from anything the app sends.
 */
export async function claimAdmin({ db, now }, callerUid, tokenEmail) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  if (await isAdmin(db, callerUid)) return { admin: true }
  const m = /^(\d+)@firstclass\.app$/.exec(String(tokenEmail || ''))
  if (!m || !ADMIN_PHONES.includes(m[1])) return { admin: false }
  await db.doc(`admins/${callerUid}`).set({ role: 'owner', phone: m[1], claimedAt: now() })
  await log(db, { action: 'admin-claimed', target: callerUid, by: callerUid }, now)
  return { admin: true }
}

export const ACTIONS = {
  resetPassword: (d, uid, data) => resetPassword(d, uid, data),
  setDisabled: (d, uid, data) => setDisabled(d, uid, data),
  deleteAccount: (d, uid, data) => deleteAccount(d, uid, data),
  setPlan: (d, uid, data) => setPlan(d, uid, data),
  claimAdmin: (d, uid, _data, email) => claimAdmin(d, uid, email)
}
