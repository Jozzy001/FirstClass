// The paywall. It is OFF until the build has VITE_PAYWALL_ON=1 (set in Vercel, then redeploy), so the code can be
// shipped and tested before any student is asked to pay.
//
// What is free: the first topic of every course (lesson and practice), plus XP, badges and the daily challenge.
// What needs the paid plan: every later topic, and the timed course tests that count toward CGPA.
// Admins always have full access. The price and length of a plan are set on the server (Vercel variables
// SEMESTER_PRICE_NGN and SEMESTER_DAYS), never here.
import { isPaidProfile } from '../lib/admin.js'

export const PAYWALL_ON = import.meta.env.VITE_PAYWALL_ON === '1'

/** Can this student open everything? Always true while the paywall is off. */
export function hasFullAccess(profile, isAdmin) {
  return !PAYWALL_ON || !!isAdmin || isPaidProfile(profile)
}

/** Is this topic closed to this student right now? */
export function topicLocked(topic, profile, isAdmin) {
  return !!topic && !topic.isFree && !hasFullAccess(profile, isAdmin)
}
