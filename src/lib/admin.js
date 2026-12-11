// Admin-only helpers. Everything here is protected twice: the Firestore rules only let admins
// read other students' profiles, and the admin API (api/admin.js) refuses anyone who is not an admin.

import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from './firebase.js'

const seam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.admin) || null

/** Is this signed-in person an admin? Never throws. */
export async function checkIsAdmin(uid) {
  const s = seam()
  if (s) return !!s.isAdmin
  try {
    const snap = await getDoc(doc(db, 'admins', uid))
    return snap.exists()
  } catch {
    return false
  }
}

/** Every student profile (newest first). Fine for thousands of students; paginate beyond that. */
export async function loadStudents() {
  const s = seam()
  if (s) return s.students
  const snap = await getDocs(query(collection(db, 'users'), limit(5000)))
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
}

export async function loadAdminLog() {
  const s = seam()
  if (s) return s.log || []
  const snap = await getDocs(query(collection(db, 'adminLog'), orderBy('at', 'desc'), limit(20)))
  return snap.docs.map((d) => {
    const x = d.data()
    return { id: d.id, action: x.action, target: x.target, by: x.by, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : null }
  })
}

/** Calls the admin API on this site (api/admin.js). Sends the login token so the server knows who is asking. */
async function call(name, data) {
  const s = seam()
  if (s) return s[name] ? s[name](data) : { admin: false }
  const [{ auth }] = await Promise.all([import('./firebase.js')])
  const me = auth.currentUser
  if (!me) throw Object.assign(new Error('Please log in again.'), { code: 'unauthenticated' })
  const token = await me.getIdToken()
  let res
  try {
    res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: name, ...data })
    })
  } catch {
    throw Object.assign(new Error('offline'), { code: 'unavailable' })
  }
  let body = null
  try {
    body = await res.json()
  } catch {
    /* not JSON: the admin API is not on this site (for example, a local test server) */
  }
  if (!res.ok) {
    const e = (body && body.error) || {}
    throw Object.assign(new Error(e.message || 'Request failed'), { code: e.code || (res.status === 404 ? 'not-deployed' : 'internal') })
  }
  return body
}

/**
 * After login: ask the server whether this account's phone number is on the admin list.
 * Students get a plain "no" once per device and are never asked again; the list itself
 * stays on the server. Never throws, and never blocks the app.
 */
export async function claimAdminIfListed(uid) {
  const flag = `fc_admin_checked_${uid}`
  try {
    if (window.localStorage.getItem(flag)) return false
  } catch {
    /* storage unavailable: just ask again */
  }
  try {
    const res = await call('claimAdmin', {})
    if (res && res.admin) return true
    try {
      window.localStorage.setItem(flag, '1')
    } catch {
      /* ignore */
    }
  } catch {
    /* functions not deployed yet, or offline: try again next login */
  }
  return false
}

export const adminResetPassword = (uid, newPassword) => call('resetPassword', { uid, newPassword })
export const adminSetDisabled = (uid, disabled) => call('setDisabled', { uid, disabled })
export const adminDeleteAccount = (uid, confirm) => call('deleteAccount', { uid, confirm })
export const adminSetPlan = (uid, plan, days, upgradeType) => call('setPlan', { uid, plan, days, upgradeType })
export const adminSetAppConfig = (settings) => call('setAppConfig', settings)

/** A readable one-time password with no look-alike characters (no 0/O, 1/l/I). */
export function generateTempPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = new Uint32Array(10)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

/** 0803... or +234803... to the international digits WhatsApp links need. */
export function whatsappNumber(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('234')) return d
  if (d.startsWith('0')) return '234' + d.slice(1)
  return d
}

export function friendlyAdminError(err) {
  const code = err && err.code ? String(err.code).replace('functions/', '') : ''
  if (code === 'permission-denied') return 'Your account is not set up as an admin.'
  if (code === 'unauthenticated') return 'Please log in again.'
  if (code === 'not-deployed') return 'The admin tools are not switched on yet. Finish the setup guide first.'
  if (code === 'not-configured') return err.message
  if (code === 'unavailable' || code === 'network-request-failed') return 'No internet connection. Try again.'
  if (err && err.message && ['invalid-argument', 'failed-precondition', 'not-found'].includes(code)) return err.message
  return 'Something went wrong. Please try again.'
}

/** Is this profile on the paid plan right now? A paid plan with an end date drops back to free by itself. */
export function isPaidProfile(profile) {
  if (!profile || profile.plan !== 'paid') return false
  if (!profile.planUntil) return true
  return Date.parse(profile.planUntil) > Date.now()
}

// ---- Promoters, referrals and messages ----------------------------------------------------------------

export const adminMakePromoter = (uid) => call('makePromoter', { uid })
export const adminRemovePromoter = (uid) => call('removePromoter', { uid })
export const adminRecordPayout = (uid, amount, note) => call('recordPayout', { uid, amount, note })
export const saveBankDetails = (b) => call('saveBank', b)
export const applyReferralCode = (code) => call('applyReferral', { code })
export const requestToBePromoter = () => call('requestPromoter', {})
export const sendChatMessage = (text, uid) => call('sendMessage', uid ? { uid, text } : { text })
export const markChatRead = (uid) => call('markRead', uid ? { uid } : {})

/** Checks a code while someone is signing up (no login yet). Returns { valid, name? }. Never throws. */
export async function previewReferralCode(code) {
  const s = seam()
  if (s && s.previewReferral) return s.previewReferral(code)
  try {
    const res = await fetch('/api/referral', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
    return await res.json()
  } catch {
    return { valid: false, unavailable: true }
  }
}

const toIso = (v) => (v && v.toDate ? v.toDate().toISOString() : v || null)

/** Admin: every promoter, referral and payout. Fine for hundreds of promoters; paginate beyond that. */
export async function loadPromoterData() {
  const s = seam()
  if (s && s.promoterData) return s.promoterData
  const [p, r, o] = await Promise.all([
    getDocs(query(collection(db, 'promoters'), limit(1000))),
    getDocs(query(collection(db, 'referrals'), limit(10000))),
    getDocs(query(collection(db, 'payouts'), limit(5000)))
  ])
  return {
    promoters: p.docs.map((d) => ({ uid: d.id, ...d.data(), createdAt: toIso(d.data().createdAt) })),
    referrals: r.docs.map((d) => ({ studentUid: d.id, ...d.data() })),
    payouts: o.docs.map((d) => ({ id: d.id, ...d.data(), at: toIso(d.data().at) }))
  }
}

/** A promoter's own referrals and payouts. */
export async function loadMyPromoterData(uid) {
  const s = seam()
  if (s && s.myPromoterData) return s.myPromoterData
  const [r, o] = await Promise.all([
    getDocs(query(collection(db, 'referrals'), where('promoterUid', '==', uid), limit(5000))),
    getDocs(query(collection(db, 'payouts'), where('promoterUid', '==', uid), limit(1000)))
  ])
  return {
    referrals: r.docs.map((d) => ({ studentUid: d.id, ...d.data() })),
    payouts: o.docs.map((d) => ({ id: d.id, ...d.data(), at: toIso(d.data().at) }))
  }
}

/** Earned, paid out and outstanding, worked out from the records. */
export function balanceOf(referrals, payouts) {
  const earned = referrals.filter((r) => r.paid).reduce((a, r) => a + (Number(r.commission) || 0), 0)
  const paidOut = payouts.reduce((a, p) => a + (Number(p.amount) || 0), 0)
  return { earned, paidOut, outstanding: earned - paidOut, signedUp: referrals.length, paid: referrals.filter((r) => r.paid).length }
}

export const PROMOTER_LINK = (code) => `${window.location.origin}/signup?ref=${code}`
