// App-wide settings that the admin can change without a new release: "free mode" (all paywalls off)
// and the exam countdown date. They live in one Firestore document, config/app.
// Everybody who is signed in can READ it; only the admin API (server) can WRITE it, see firestore.rules.
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from './firebase.js'

// UNIBEN's published 2026/2027 calendar: first-semester exams start Monday 1 February 2027 for most faculties
// (8-20 Feb for all faculties, GST 22-24 Feb). The admin can change this date any time.
export const DEFAULT_CONFIG = { freeMode: false, examDate: '2027-02-01', examLabel: 'First semester exams', promoterRate: 500 }

const CACHE_KEY = 'fc_app_config'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Turns whatever is stored into a safe, complete settings object. */
export function normalizeConfig(d) {
  const x = d && typeof d === 'object' ? d : {}
  const examDate = 'examDate' in x ? (typeof x.examDate === 'string' && DATE_RE.test(x.examDate) ? x.examDate : '') : DEFAULT_CONFIG.examDate
  const label = typeof x.examLabel === 'string' && x.examLabel.trim() ? x.examLabel.trim().slice(0, 60) : DEFAULT_CONFIG.examLabel
  const rate = Number.isInteger(x.promoterRate) && x.promoterRate >= 50 && x.promoterRate <= 50000 ? x.promoterRate : DEFAULT_CONFIG.promoterRate
  return { freeMode: x.freeMode === true, examDate, examLabel: label, promoterRate: rate }
}

function loadCached() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (raw) return normalizeConfig(JSON.parse(raw))
  } catch {
    /* storage unavailable or damaged: use the defaults */
  }
  return { ...DEFAULT_CONFIG }
}

let current = loadCached()

/** The latest settings this device knows about. */
export const getAppConfig = () => current

/** Listens for changes. Calls onChange right away with what is saved, and again whenever the admin changes it. */
export function startAppConfig(onChange, onError) {
  if (import.meta.env.VITE_E2E && window.__FC_TEST__) return () => {}
  return onSnapshot(
    doc(db, 'config', 'app'),
    (snap) => {
      current = normalizeConfig(snap.exists() ? snap.data() : {})
      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(current))
      } catch {
        /* storage unavailable */
      }
      onChange(current)
    },
    (err) => onError && onError(err)
  )
}

/** Whole days from today until the given YYYY-MM-DD date (0 = today, negative = already past). null if no valid date. */
export function daysUntil(dateStr, from = new Date()) {
  if (!dateStr || !DATE_RE.test(dateStr)) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  if (Number.isNaN(target.getTime())) return null
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  return Math.round((target - today) / 864e5)
}

export function formatExamDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
