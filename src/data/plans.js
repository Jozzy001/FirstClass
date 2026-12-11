// The paywall. It is ON. To switch it off in an emergency, set VITE_PAYWALL_ON=0 in Vercel and redeploy.
//
// What is free: the first topic of every course (lesson and practice), plus XP, badges and the daily challenge.
// What needs the paid plan: every later topic, and the timed course tests that count toward CGPA.
// Admins always have full access. The price and length of a plan are set on the server (Vercel variables
// SEMESTER_PRICE_NGN and SEMESTER_DAYS), never here.
import { isPaidProfile } from '../lib/admin.js'
import { getAppConfig } from '../lib/appConfig.js'

export const PAYWALL_ON = import.meta.env.VITE_PAYWALL_ON !== '0'

// An admin can look at the app the way a student sees it (locks included). Kept on this device only.
const PREVIEW_KEY = 'fc_preview_student'
export function previewingAsStudent() {
  try { return localStorage.getItem(PREVIEW_KEY) === '1' } catch { return false }
}
export function setPreviewAsStudent(on) {
  try { on ? localStorage.setItem(PREVIEW_KEY, '1') : localStorage.removeItem(PREVIEW_KEY) } catch { /* storage unavailable */ }
}

/** Is free mode on? The admin switches it from the Admin page; while it is on every paywall is open. */
export const freeModeOn = () => getAppConfig().freeMode === true

/** Can this student open everything? Always true while the paywall is off or free mode is on. */
export function hasFullAccess(profile, isAdmin) {
  return !PAYWALL_ON || freeModeOn() || (!!isAdmin && !previewingAsStudent()) || isPaidProfile(profile)
}

/** Is this topic closed to this student right now? */
export function topicLocked(topic, profile, isAdmin) {
  return !!topic && !topic.isFree && !hasFullAccess(profile, isAdmin)
}
