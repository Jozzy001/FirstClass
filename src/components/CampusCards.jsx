import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getCampusState } from '../lib/campusState.js'
import { asksForCgpa, cgpaReminderDue, effectiveLevel, nextLevel, paceById, paceStatus, parseCgpa } from '../lib/campus.js'

const REMINDER_KEY = 'fc_cgpa_reminder_at'
const readReminder = () => { try { return Number(localStorage.getItem(REMINDER_KEY)) || 0 } catch { return 0 } }
const writeReminder = (ms) => { try { localStorage.setItem(REMINDER_KEY, String(ms)) } catch { /* storage unavailable: the reminder will simply show again next visit */ } }

const cgpaSeam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.saveCgpa) || null

/** Enter or change the CGPA. Only for students above 100 level. */
export function CgpaCard() {
  const { user, profile, refreshProfile } = useAuth()
  const [value, setValue] = useState(typeof profile?.cgpa === 'number' ? String(profile.cgpa) : '')
  const [state, setState] = useState({ busy: false, done: false, error: null })
  if (!asksForCgpa(profile)) return null
  const parsed = parseCgpa(value)
  const changed = parsed !== null && parsed !== profile?.cgpa

  async function save(e) {
    e.preventDefault()
    if (parsed === null) return setState({ busy: false, done: false, error: 'Enter a number from 0 to 5, for example 3.45.' })
    setState({ busy: true, done: false, error: null })
    try {
      const seam = cgpaSeam()
      if (seam) await seam(parsed)
      else await setDoc(doc(db, 'users', user.uid), { cgpa: parsed }, { merge: true })
      await refreshProfile()
      setState({ busy: false, done: true, error: null })
    } catch {
      setState({ busy: false, done: false, error: 'We could not save that. Check your internet connection and try again.' })
    }
  }

  return (
    <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="cgpa-card-form">
      <h2 className="font-display text-lg font-semibold mb-1">Your CGPA</h2>
      <p className="text-xs text-graphite/55 mb-3">Optional, out of 5.0. {typeof profile?.cgpa === 'number' ? '' : 'We will keep reminding you until you add it.'}</p>
      <form onSubmit={save} className="flex flex-col sm:flex-row gap-3">
        <input
          value={value}
          onChange={(e) => { setValue(e.target.value); setState((s) => ({ ...s, done: false, error: null })) }}
          inputMode="decimal"
          placeholder="For example 3.45"
          aria-label="Your CGPA"
          className="flex-1 border border-line rounded px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-cobalt"
          data-testid="cgpa-save-input"
        />
        <button type="submit" disabled={state.busy || !changed} className="press bg-cobalt text-white px-5 py-3 rounded font-medium text-sm disabled:opacity-40" data-testid="cgpa-save">
          {state.busy ? 'Saving…' : 'Save'}
        </button>
      </form>
      {state.error && <div className="text-sm text-rose mt-2" role="alert">{state.error}</div>}
      {state.done && <div className="text-sm text-mint font-medium mt-2" data-testid="cgpa-saved">Saved.</div>}
    </section>
  )
}

/** Reminder banner for students above 100 level who have not given a CGPA. Hidden for 3 days after "Remind me later". */
export function CgpaReminder() {
  const { profile } = useAuth()
  const [last, setLast] = useState(readReminder)
  if (!cgpaReminderDue(profile, last)) return null
  return (
    <div className="bg-cobalt-pale border border-cobalt/15 rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2" data-testid="cgpa-reminder">
      <span className="text-sm flex-1 min-w-[200px]">Add your CGPA so your records are complete. It takes a few seconds.</span>
      <Link to="/account" className="press text-sm font-medium text-cobalt px-2 py-2" data-testid="cgpa-reminder-add">Add it</Link>
      <button onClick={() => { const now = Date.now(); writeReminder(now); setLast(now) }} className="press text-sm text-graphite/55 px-2 py-2">Remind me later</button>
    </div>
  )
}

const STATE_TEXT = {
  ahead: ['Ahead of your plan', 'text-mint'],
  'on-track': ['On track', 'text-cobalt'],
  behind: ['Behind your plan', 'text-flame'],
  finished: ['All topics passed', 'text-mint']
}

/** The study plan: the chosen pace against what the student has actually passed. */
export function StudyPlanCard() {
  const { profile } = useAuth()
  const s = useMemo(() => getCampusState(profile), [profile])
  if (!s.totalTopics) return null
  const pace = paceById(profile?.pace)
  const status = pace ? paceStatus({ paceId: pace.id, startedMs: Date.parse(profile.paceStartedAt), doneFraction: s.doneFraction, totalTopics: s.totalTopics }) : null
  if (!status) {
    return (
      <div className="bg-white border border-line rounded-2xl p-5 mb-5 flex flex-wrap items-center justify-between gap-3" data-testid="plan-card">
        <div>
          <div className="font-display text-base font-semibold">Set your study pace</div>
          <div className="text-sm text-graphite/60">Choose how fast you want to finish, and we will tell you if you are on track.</div>
        </div>
        <Link to="/pick-pace" className="press bg-cobalt text-white px-5 py-2.5 rounded font-medium text-sm" data-testid="plan-set">Choose pace</Link>
      </div>
    )
  }
  const [label, tone] = STATE_TEXT[status.state]
  return (
    <div className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-5" data-testid="plan-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div className="font-display text-base font-semibold">Your plan · {pace.label} · week {status.weekNo} of {status.weeks}</div>
        <div className={`text-sm font-medium ${tone}`} data-testid="plan-state">{label}</div>
      </div>
      <div className="relative h-2.5 bg-paper-2 rounded-full overflow-hidden mb-2" aria-hidden="true">
        <div className="absolute inset-y-0 left-0 bg-cobalt rounded-full" style={{ width: `${status.donePct}%` }} />
        <div className="absolute inset-y-0 w-0.5 bg-flame" style={{ left: `${Math.min(99, status.targetPct)}%` }} />
      </div>
      <div className="text-xs text-graphite/55 flex flex-wrap justify-between gap-2">
        <span>{s.passedTopics} of {s.totalTopics} topics passed ({status.donePct}%). The orange mark is where your plan says you should be.</span>
        <Link to="/pick-pace" className="text-cobalt font-medium">Change pace</Link>
      </div>
    </div>
  )
}

/** A small link to the study tools, shown on the dashboard. */
export function ToolsCard() {
  return (
    <Link to="/tools" className="press block bg-white border border-line rounded-2xl p-5 mb-5" data-testid="tools-card">
      <div className="font-display text-base font-semibold">Study tools</div>
      <div className="text-sm text-graphite/60">Scientific calculator, unit converter, periodic table, flashcards and more.</div>
    </Link>
  )
}

/** Where the student stands on the way to the next level. */
export function PromotionCard() {
  const { profile } = useAuth()
  const s = useMemo(() => getCampusState(profile), [profile])
  const level = effectiveLevel(profile)
  const p = s.promotion
  if (!p.live) return null
  const next = nextLevel(level)
  return (
    <Link to="/promotion" className={`press block rounded-2xl p-5 sm:p-6 mb-5 ${p.eligible ? 'bg-mint-pale border border-mint/30' : 'bg-white border border-line'}`} data-testid="promotion-card">
      <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide mb-1">{level} level</div>
      <div className="font-display text-lg font-semibold">
        {p.eligible ? (next ? `You are ready for ${next} level` : 'You have passed every course of this level') : `${p.passed} of ${p.live} course exams passed`}
      </div>
      <div className="text-sm text-graphite/60 mt-0.5">
        {p.eligible ? 'Open your promotion page to move up.' : 'Pass every topic test, then write each course exam, to move up a level.'}
      </div>
    </Link>
  )
}
