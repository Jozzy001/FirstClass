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
  if (!(await isAdmin(db, callerUid))) throw new AdminError('permission-denied', 'This action is for Alma Online admins only.')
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
 * An incomplete account with neither is confirmed by typing DELETE.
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
  // An incomplete account (no phone number and no name, e.g. a sign-up that never finished) has nothing to type,
  // so for those the word DELETE is the confirmation.
  const matches = !phone && !name ? typed.toUpperCase() === 'DELETE' : typed === phone || (!!name && typed.toLowerCase() === name.toLowerCase())
  if (!typed || !matches) {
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
  let upgradeType = null
  if (plan === 'paid') {
    upgradeType = data.upgradeType
    if (upgradeType !== 'purchase' && upgradeType !== 'gift') {
      throw new AdminError('invalid-argument', 'Choose a paid upgrade (payment received) or a free upgrade (a gift).')
    }
  }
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
  await log(db, { action: plan === 'paid' ? (days ? `plan-paid-${days}d` : 'plan-paid') : 'plan-free', target: uid, by: callerUid, ...(upgradeType ? { upgradeType } : {}) }, now)
  // Only a real payment (never a gift) earns the student's promoter their first-payment commission.
  if (upgradeType === 'purchase') await creditFirstPayment(db, uid, `admin:${callerUid}`, new Date().toISOString())
  return { ok: true, plan, planUntil, upgradeType }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const validDate = (s) => typeof s === 'string' && DATE_RE.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s

/**
 * App-wide settings: free mode (every paywall open) and the exam countdown (date and label).
 * Send only the fields you want to change. An empty examDate hides the countdown.
 */
export async function setAppConfig({ db, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const d = data || {}
  const patch = {}
  if ('freeMode' in d) {
    if (typeof d.freeMode !== 'boolean') throw new AdminError('invalid-argument', 'Say whether free mode is on or off.')
    patch.freeMode = d.freeMode
  }
  if ('examDate' in d) {
    if (d.examDate === '' || d.examDate === null) patch.examDate = ''
    else if (validDate(d.examDate)) patch.examDate = d.examDate
    else throw new AdminError('invalid-argument', 'That is not a valid date.')
  }
  if ('examLabel' in d) {
    const label = typeof d.examLabel === 'string' ? d.examLabel.trim() : ''
    if (!label || label.length > 60) throw new AdminError('invalid-argument', 'Give the exam a name of up to 60 characters.')
    patch.examLabel = label
  }
  if ('promoterRate' in d) {
    const r = d.promoterRate
    if (!Number.isInteger(r) || r < MIN_PROMOTER_RATE || r > MAX_PROMOTER_RATE) {
      throw new AdminError('invalid-argument', `The promoter amount must be a whole number from ₦${MIN_PROMOTER_RATE} to ₦${MAX_PROMOTER_RATE}.`)
    }
    patch.promoterRate = r
  }
  if (!Object.keys(patch).length) throw new AdminError('invalid-argument', 'Nothing to change.')
  await db.doc('config/app').set({ ...patch, updatedAt: now(), updatedBy: callerUid }, { merge: true })
  if ('freeMode' in patch) await log(db, { action: patch.freeMode ? 'free-mode-on' : 'free-mode-off', target: 'config/app', by: callerUid }, now)
  if ('promoterRate' in patch) await log(db, { action: `promoter-rate-${patch.promoterRate}`, target: 'config/app', by: callerUid }, now)
  if ('examDate' in patch) await log(db, { action: patch.examDate ? `exam-date-${patch.examDate}` : 'exam-countdown-hidden', target: 'config/app', by: callerUid }, now)
  return { ok: true, ...patch }
}

// ---------------------------------------------------------------------------------------------------------
// Promoters, referrals, payouts and in-app messages
// ---------------------------------------------------------------------------------------------------------
// Money rules, in short:
//  - A referral is attached by the server only (a student can never write it themselves), once, within 24 hours
//    of signing up and before their first payment. A promoter cannot use their own code.
//  - The promoter earns the commission once per student, on that student's FIRST real payment: a Paystack payment,
//    or an admin "paid upgrade". A free upgrade (gift) never earns anything.
//  - Earned = sum of commissions on paid referrals. Paid out = sum of payouts. Outstanding = earned - paid out.
//    Nothing is ever overwritten: payouts are dated lines, so any dispute can be checked.

export const DEFAULT_PROMOTER_RATE = 500
export const MIN_PROMOTER_RATE = 50
export const MAX_PROMOTER_RATE = 50000
export const REFERRAL_WINDOW_MS = 24 * 3600 * 1000
export const MAX_MESSAGE = 1000
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I look-alikes
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/

const firstName = (name) => String(name || 'Student').trim().split(/\s+/)[0].slice(0, 20) || 'Student'

/** A readable code: up to three letters of the person's name, then random characters. e.g. ADA7K2 */
export function makeCode(name, rand = Math.random) {
  const letters = String(name || '').toUpperCase().replace(/[^A-HJ-NP-Z]/g, '').slice(0, 3)
  let code = letters
  while (code.length < 6) code += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]
  return code
}

export function cleanCode(raw) {
  const c = String(raw || '').toUpperCase().replace(/[\s-]/g, '')
  return CODE_RE.test(c) ? c : null
}

async function promoterRate(db) {
  const snap = await db.doc('config/app').get()
  const r = snap.exists ? Number(snap.data().promoterRate) : NaN
  return Number.isInteger(r) && r >= MIN_PROMOTER_RATE && r <= MAX_PROMOTER_RATE ? r : DEFAULT_PROMOTER_RATE
}

/** Earned, paid out and outstanding for one promoter, worked out fresh from the records. */
export async function promoterBalance(db, uid) {
  const [paid, outs] = await Promise.all([
    db.collection('referrals').where('promoterUid', '==', uid).where('paid', '==', true).get(),
    db.collection('payouts').where('promoterUid', '==', uid).get()
  ])
  const earned = paid.docs.reduce((a, d) => a + (Number(d.data().commission) || 0), 0)
  const paidOut = outs.docs.reduce((a, d) => a + (Number(d.data().amount) || 0), 0)
  return { earned, paidOut, outstanding: earned - paidOut }
}

/**
 * Called whenever a student makes a real payment. If a promoter referred them and this is their first payment,
 * the promoter earns the commission. Safe to call again and again: it only ever pays once per student.
 */
export async function creditFirstPayment(db, studentUid, paymentRef, whenIso) {
  const refDoc = db.doc(`referrals/${studentUid}`)
  const first = await refDoc.get()
  if (!first.exists || first.data().paid) return { credited: false }
  let credited = false
  await db.runTransaction(async (t) => {
    const [r, cfg] = await Promise.all([t.get(refDoc), t.get(db.doc('config/app'))])
    if (!r.exists || r.data().paid) return
    const rate = cfg.exists ? Number(cfg.data().promoterRate) : NaN
    const commission = Number.isInteger(rate) && rate >= MIN_PROMOTER_RATE && rate <= MAX_PROMOTER_RATE ? rate : DEFAULT_PROMOTER_RATE
    t.set(refDoc, { paid: true, paidAt: whenIso, commission, paymentRef }, { merge: true })
    credited = true
  })
  return { credited }
}

/** Adds a message to a student's conversation with the admin and updates the unread flags. */
async function addMessage(db, now, studentUid, studentName, { from, text, kind }) {
  await db.collection(`threads/${studentUid}/messages`).add({ from, text, kind: kind || null, at: now() })
  await db.doc(`threads/${studentUid}`).set(
    {
      studentName: studentName || 'Student',
      lastText: text.slice(0, 120),
      lastFrom: from,
      lastAt: now(),
      unreadForAdmin: from === 'student',
      unreadForStudent: from === 'admin',
      ...(kind === 'promoter-request' ? { promoterRequest: true } : {})
    },
    { merge: true }
  )
}

async function usernameOf(db, uid) {
  const snap = await db.doc(`users/${uid}`).get()
  return snap.exists ? (snap.data() || {}).username || 'Student' : null
}

/** Admin: turn a student into a promoter and give them a code. */
export async function makePromoter({ db, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  const name = await usernameOf(db, uid)
  if (name === null) throw new AdminError('not-found', 'No such student.')
  const promoRef = db.doc(`promoters/${uid}`)
  const existing = await promoRef.get()
  let code
  if (existing.exists) {
    const p = existing.data()
    if (p.active) throw new AdminError('failed-precondition', `${name} is already a promoter.`)
    code = p.code // coming back: keep their old code so links they shared still work
    await db.doc(`promoterCodes/${code}`).set({ uid, active: true }, { merge: true })
    await promoRef.set({ active: true, username: name, reactivatedAt: now() }, { merge: true })
  } else {
    let made = false
    for (let i = 0; i < 12 && !made; i++) {
      const candidate = makeCode(name)
      await db.runTransaction(async (t) => {
        const taken = await t.get(db.doc(`promoterCodes/${candidate}`))
        if (taken.exists) return
        t.set(db.doc(`promoterCodes/${candidate}`), { uid, active: true })
        t.set(promoRef, { code: candidate, username: name, active: true, bank: null, createdAt: now() })
        code = candidate
        made = true
      })
    }
    if (!made) throw new AdminError('unavailable', 'Could not create a code. Please try again.')
  }
  await addMessage(db, now, uid, name, {
    from: 'admin',
    text: `You are now a Alma Online promoter! Your code is ${code}. Open "Promoter" in the menu to see your link, add your bank details, and track everyone you bring in. You earn on each friend's first payment.`
  })
  await db.doc(`threads/${uid}`).set({ promoterRequest: false }, { merge: true })
  await log(db, { action: 'make-promoter', target: uid, by: callerUid }, now)
  return { ok: true, code }
}

/** Admin: stop a promoter from getting new sign-ups. Their history and any balance owed stay. */
export async function removePromoter({ db, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  const promoRef = db.doc(`promoters/${uid}`)
  const snap = await promoRef.get()
  if (!snap.exists) throw new AdminError('not-found', 'That person is not a promoter.')
  const p = snap.data()
  await promoRef.set({ active: false, endedAt: now() }, { merge: true })
  await db.doc(`promoterCodes/${p.code}`).set({ active: false }, { merge: true })
  await addMessage(db, now, uid, p.username, {
    from: 'admin',
    text: 'Your promoter access has ended. New sign-ups can no longer use your code. Anything already earned and not yet paid is still owed to you.'
  })
  await log(db, { action: 'remove-promoter', target: uid, by: callerUid }, now)
  return { ok: true }
}

/** Admin: record that you paid a promoter. Cannot be more than they are owed. */
export async function recordPayout({ db, now }, callerUid, data) {
  await requireAdmin(db, callerUid)
  const uid = requireTarget(data)
  const amount = data && data.amount
  if (!Number.isInteger(amount) || amount < 1 || amount > 10000000) throw new AdminError('invalid-argument', 'Enter the amount in whole naira.')
  const note = data && typeof data.note === 'string' ? data.note.trim().slice(0, 100) : ''
  const promo = await db.doc(`promoters/${uid}`).get()
  if (!promo.exists) throw new AdminError('not-found', 'That person is not a promoter.')
  const bal = await promoterBalance(db, uid)
  if (amount > bal.outstanding) {
    throw new AdminError('failed-precondition', `They are owed ₦${bal.outstanding.toLocaleString('en-NG')}. You cannot record more than that.`)
  }
  await db.collection('payouts').add({ promoterUid: uid, amount, note, by: callerUid, at: now() })
  await addMessage(db, now, uid, promo.data().username, {
    from: 'admin',
    text: `We have paid you ₦${amount.toLocaleString('en-NG')}. Please check your account. Your remaining balance is ₦${(bal.outstanding - amount).toLocaleString('en-NG')}.`
  })
  await log(db, { action: `payout-${amount}`, target: uid, by: callerUid }, now)
  return { ok: true, outstanding: bal.outstanding - amount }
}

/** A promoter saves where to be paid. */
export async function saveBank({ db, now }, callerUid, data) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  const ref = db.doc(`promoters/${callerUid}`)
  const snap = await ref.get()
  if (!snap.exists || !snap.data().active) throw new AdminError('permission-denied', 'This is for promoters only.')
  const bankName = typeof data.bankName === 'string' ? data.bankName.trim() : ''
  const accountName = typeof data.accountName === 'string' ? data.accountName.trim() : ''
  const accountNumber = typeof data.accountNumber === 'string' ? data.accountNumber.replace(/\s/g, '') : ''
  if (bankName.length < 2 || bankName.length > 60) throw new AdminError('invalid-argument', 'Enter your bank name.')
  if (accountName.length < 2 || accountName.length > 80) throw new AdminError('invalid-argument', 'Enter the name on the account.')
  if (!/^\d{10}$/.test(accountNumber)) throw new AdminError('invalid-argument', 'An account number is 10 digits.')
  await ref.set({ bank: { bankName, accountName, accountNumber, savedAt: now() } }, { merge: true })
  return { ok: true }
}

/** Public check used while signing up: is this code real, and whose is it? Returns only a first name. */
export async function previewReferral({ db }, rawCode) {
  const code = cleanCode(rawCode)
  if (!code) return { valid: false }
  const c = await db.doc(`promoterCodes/${code}`).get()
  if (!c.exists || !c.data().active) return { valid: false }
  const p = await db.doc(`promoters/${c.data().uid}`).get()
  if (!p.exists || !p.data().active) return { valid: false }
  return { valid: true, name: firstName(p.data().username) }
}

/** A student adds a promoter's code. Only within 24 hours of signing up and before their first payment. */
export async function applyReferral({ db }, callerUid, data) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  const code = cleanCode(data && data.code)
  if (!code) throw new AdminError('invalid-argument', 'That code does not look right. A code is 6 letters and numbers.')
  const userRef = db.doc(`users/${callerUid}`)
  const u = await userRef.get()
  if (!u.exists) throw new AdminError('not-found', 'Please finish setting up your account first.')
  const profile = u.data() || {}
  if (profile.referredBy) throw new AdminError('failed-precondition', 'You have already added a code.')
  if (profile.plan === 'paid') throw new AdminError('failed-precondition', 'A code can only be added before your first payment.')
  const joined = Date.parse(profile.createdAt)
  if (!Number.isFinite(joined) || Date.now() - joined > REFERRAL_WINDOW_MS) {
    throw new AdminError('failed-precondition', 'A code can only be added in the first 24 hours after you sign up.')
  }
  const c = await db.doc(`promoterCodes/${code}`).get()
  if (!c.exists || !c.data().active) throw new AdminError('not-found', 'We do not know that code. Check it and try again.')
  const promoterUid = c.data().uid
  if (promoterUid === callerUid) throw new AdminError('failed-precondition', 'You cannot use your own code.')
  const p = await db.doc(`promoters/${promoterUid}`).get()
  if (!p.exists || !p.data().active) throw new AdminError('not-found', 'We do not know that code. Check it and try again.')
  const joinedAt = new Date().toISOString()
  await db.runTransaction(async (t) => {
    const fresh = await t.get(userRef)
    if (fresh.data() && fresh.data().referredBy) throw new AdminError('failed-precondition', 'You have already added a code.')
    t.set(userRef, { referredBy: promoterUid, referralCode: code, referredAt: joinedAt }, { merge: true })
    t.set(db.doc(`referrals/${callerUid}`), { promoterUid, code, studentName: profile.username || 'Student', joinedAt, paid: false })
  })
  return { ok: true, name: firstName(p.data().username) }
}

/**
 * Messages between the admin and a student. A student can only write to their own conversation with the admin.
 * An admin must say which student. Limits: 1,000 characters, 2 seconds between messages, 40 a day.
 */
export async function sendMessage({ db, now }, callerUid, data) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  const text = data && typeof data.text === 'string' ? data.text.trim() : ''
  if (!text || text.length > MAX_MESSAGE) throw new AdminError('invalid-argument', `Write a message of up to ${MAX_MESSAGE} characters.`)
  const admin = await isAdmin(db, callerUid)
  if (admin) {
    const uid = requireTarget(data)
    const name = await usernameOf(db, uid)
    if (name === null) throw new AdminError('not-found', 'No such student.')
    await addMessage(db, now, uid, name, { from: 'admin', text })
    return { ok: true }
  }
  const name = await usernameOf(db, callerUid)
  if (name === null) throw new AdminError('not-found', 'Please finish setting up your account first.')
  const tRef = db.doc(`threads/${callerUid}`)
  const th = await tRef.get()
  const t0 = th.exists ? th.data() : {}
  const nowMs = Date.now()
  if (nowMs - (Number(t0.lastStudentMs) || 0) < 2000) throw new AdminError('failed-precondition', 'Please wait a moment before sending another message.')
  const day = new Date(nowMs).toISOString().slice(0, 10)
  const count = t0.studentDay === day ? Number(t0.studentDayCount) || 0 : 0
  if (count >= 40) throw new AdminError('failed-precondition', 'You have sent a lot of messages today. Please try again tomorrow.')
  await addMessage(db, now, callerUid, name, { from: 'student', text })
  await tRef.set({ lastStudentMs: nowMs, studentDay: day, studentDayCount: count + 1 }, { merge: true })
  return { ok: true }
}

/** Mark a conversation as read: by the student (their own) or by the admin (for the student they name). */
export async function markRead({ db }, callerUid, data) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  const admin = await isAdmin(db, callerUid)
  const uid = admin && data && data.uid ? requireTarget(data) : callerUid
  const ref = db.doc(`threads/${uid}`)
  const snap = await ref.get()
  if (!snap.exists) return { ok: true }
  await ref.set(admin && uid !== callerUid ? { unreadForAdmin: false } : { unreadForStudent: false }, { merge: true })
  return { ok: true }
}

/** A student says they would like to become a promoter. The admin sees it in the inbox. */
export async function requestPromoter({ db, now }, callerUid) {
  if (!callerUid) throw new AdminError('unauthenticated', 'Please log in first.')
  const name = await usernameOf(db, callerUid)
  if (name === null) throw new AdminError('not-found', 'Please finish setting up your account first.')
  const p = await db.doc(`promoters/${callerUid}`).get()
  if (p.exists && p.data().active) throw new AdminError('failed-precondition', 'You are already a promoter.')
  const th = await db.doc(`threads/${callerUid}`).get()
  if (th.exists && th.data().promoterRequest) return { ok: true, already: true }
  await addMessage(db, now, callerUid, name, {
    from: 'student',
    kind: 'promoter-request',
    text: 'Hello! I would like to become a Alma Online promoter. Please tell me how it works.'
  })
  return { ok: true }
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
  setAppConfig: (d, uid, data) => setAppConfig(d, uid, data),
  claimAdmin: (d, uid, _data, email) => claimAdmin(d, uid, email),
  makePromoter: (d, uid, data) => makePromoter(d, uid, data),
  removePromoter: (d, uid, data) => removePromoter(d, uid, data),
  recordPayout: (d, uid, data) => recordPayout(d, uid, data),
  saveBank: (d, uid, data) => saveBank(d, uid, data || {}),
  applyReferral: (d, uid, data) => applyReferral(d, uid, data),
  sendMessage: (d, uid, data) => sendMessage(d, uid, data),
  markRead: (d, uid, data) => markRead(d, uid, data),
  requestPromoter: (d, uid) => requestPromoter(d, uid)
}
