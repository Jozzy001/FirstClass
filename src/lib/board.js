// Leaderboards. Each student has one small public entry (username, picture, XP) that the app refreshes after
// their progress syncs. Usernames only: no phone numbers, names or emails ever go on a board.
//
//   lb_<group>                 overall board            (group = uni | exam)
//   lbw_<group>_<monday>       this week's board, one collection per week (a new week starts every Monday)
//
// XP itself is worked out on the student's device from their results (see gamify.js), the same number shown on their
// dashboard. The server rules only check the shape of an entry, so a determined person could type a fake XP number; the
// boards are for motivation, not for prizes.

import { collection, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, setDoc, where } from 'firebase/firestore'
import { db } from './firebase.js'
import { getGameState } from './gamify.js'
import { boardGroup } from './stage.js'

export const BOARD_SIZE = 50
const MIN_GAP_MS = 20000

/** Monday of the week as YYYY-MM-DD (a week runs Monday to Sunday). */
export function weekId(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const back = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - back)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export const overallName = (group) => `lb_${group}`
export const weeklyName = (group, wk = weekId()) => `lbw_${group}_${wk}`

/** Days, hours and minutes until the weekly board resets (next Monday, 00:00). */
export function untilReset(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  next.setDate(next.getDate() + (8 - (next.getDay() || 7)))
  const ms = Math.max(0, next - now)
  return { days: Math.floor(ms / 86400000), hours: Math.floor((ms % 86400000) / 3600000), minutes: Math.floor((ms % 3600000) / 60000) }
}

let current = null // { uid, profile }
let lastSent = { at: 0, key: '' }

/** The auth layer tells us who is signed in, so the sync can refresh their board entry. */
export function setBoardUser(uid, profile) {
  current = uid && profile ? { uid, profile } : null
}

function cleanName(profile) {
  return String(profile?.username || 'Student').trim().slice(0, 24) || 'Student'
}

/** Writes this student's entry to both boards. Quiet on any failure: a board problem must never affect studying. */
export async function pushBoard({ force = false } = {}) {
  if (!current) return null
  if (import.meta.env.VITE_E2E && typeof window !== 'undefined' && window.__FC_TEST__) return null
  const { uid, profile } = current
  const group = boardGroup(profile)
  const xp = getGameState().xp
  if (!xp || xp < 1) return null
  const wk = weekId()
  const u = cleanName(profile)
  const a = profile.avatar || null
  const p = profile.photo && profile.photo.length < 9000 ? profile.photo : null
  const key = [xp, u, a, p ? p.length : 0, wk].join('|')
  if (!force && key === lastSent.key) return null
  if (!force && Date.now() - lastSent.at < MIN_GAP_MS) return null
  lastSent = { at: Date.now(), key }
  try {
    const ref = doc(db, overallName(group), uid)
    let base = xp
    let prevWk = null
    try {
      const snap = await getDoc(ref)
      if (snap.exists()) {
        const d = snap.data()
        prevWk = d.wk
        base = d.wk === wk && Number.isFinite(d.wb) ? d.wb : Number.isFinite(d.xp) ? d.xp : xp
      }
    } catch { /* first write */ }
    if (prevWk !== wk && prevWk !== null) base = Math.min(base, xp)
    const wx = Math.max(0, xp - base)
    const t = Date.now()
    await setDoc(ref, { u, a, p, xp, wk, wb: base, wx, t })
    await setDoc(doc(db, weeklyName(group, wk), uid), { u, a, p, x: wx, t })
    return { xp, wx }
  } catch {
    lastSent = { at: 0, key: '' }
    return null
  }
}

/** The top of a board, best first. kind = 'overall' | 'weekly'. */
export async function loadBoard(group, kind) {
  const weekly = kind === 'weekly'
  const col = collection(db, weekly ? weeklyName(group) : overallName(group))
  const field = weekly ? 'x' : 'xp'
  const snap = await getDocs(query(col, orderBy(field, 'desc'), limit(BOARD_SIZE)))
  return snap.docs.map((d, i) => {
    const v = d.data()
    return { uid: d.id, rank: i + 1, name: v.u || 'Student', avatar: v.a || null, photo: v.p || null, xp: weekly ? v.x || 0 : v.xp || 0 }
  })
}

/** This student's own position on a board (1 = top), or null if they are not on it yet. */
export async function myRank(group, kind, uid) {
  const weekly = kind === 'weekly'
  const name = weekly ? weeklyName(group) : overallName(group)
  const field = weekly ? 'x' : 'xp'
  const me = await getDoc(doc(db, name, uid))
  if (!me.exists()) return null
  const mine = weekly ? me.data().x || 0 : me.data().xp || 0
  const ahead = await getCountFromServer(query(collection(db, name), where(field, '>', mine)))
  const total = await getCountFromServer(collection(db, name))
  return { rank: ahead.data().count + 1, total: total.data().count, xp: mine }
}

/** The student just above and just below this one on a board, for the "X is passing you" messages. */
export async function neighbours(group, kind, uid) {
  const weekly = kind === 'weekly'
  const name = weekly ? weeklyName(group) : overallName(group)
  const field = weekly ? 'x' : 'xp'
  const me = await getDoc(doc(db, name, uid))
  if (!me.exists()) return null
  const mine = weekly ? me.data().x || 0 : me.data().xp || 0
  const pick = (snap) => {
    const d = snap.docs.find((x) => x.id !== uid)
    if (!d) return null
    const v = d.data()
    return { uid: d.id, name: v.u || 'Someone', avatar: v.a || null, photo: v.p || null, xp: weekly ? v.x || 0 : v.xp || 0 }
  }
  const above = await getDocs(query(collection(db, name), where(field, '>=', mine), orderBy(field, 'asc'), limit(3)))
  const below = await getDocs(query(collection(db, name), where(field, '<=', mine), orderBy(field, 'desc'), limit(3)))
  return { mine, above: pick(above), below: pick(below) }
}
