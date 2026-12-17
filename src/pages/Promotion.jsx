import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { displayCode } from '../data/courseData.js'
import { getCampusState } from '../lib/campusState.js'
import { calculateGPA, scoreToGrade } from '../lib/grading.js'
import { EXAM_PASS_SCORE, effectiveLevel, nextLevel } from '../lib/campus.js'

const STAGE = {
  learning: { text: 'Finish the topics', tone: 'text-graphite/60' },
  'exam-ready': { text: 'Ready for the exam', tone: 'text-cobalt' },
  failed: { text: 'Retake the exam', tone: 'text-flame' },
  passed: { text: 'Passed', tone: 'text-mint' },
  pending: { text: 'Notes coming soon', tone: 'text-graphite/50' }
}

export default function Promotion() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const s = useMemo(() => getCampusState(profile), [profile])
  const level = effectiveLevel(profile)
  const next = nextLevel(level)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const p = s.promotion

  const live = s.courses.filter((c) => c.hasContent && c.examScore !== null)
  const gpa = calculateGPA(live.map((c) => ({ courseCode: c.code, creditUnits: c.creditUnits, score: c.examScore }))).gpa

  async function finishHere() {
    if (!p.eligible || !user) return
    setBusy(true)
    setError(null)
    try {
      const entry = { level, gpa, promotedAt: new Date().toISOString(), courses: live.map((c) => ({ code: c.code, score: c.examScore })), final: true }
      await setDoc(doc(db, 'users', user.uid), {
        completedAt: new Date().toISOString(),
        levelHistory: [...(Array.isArray(profile?.levelHistory) ? profile.levelHistory : []), entry],
        ...(typeof profile?.cgpa !== 'number' && gpa !== null ? { cgpa: gpa } : {})
      }, { merge: true })
      await refreshProfile()
      setBusy(false)
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
      setBusy(false)
    }
  }

  async function promote() {
    if (!p.eligible || !next || !user) return
    setBusy(true)
    setError(null)
    try {
      const entry = {
        level,
        gpa,
        promotedAt: new Date().toISOString(),
        courses: live.map((c) => ({ code: c.code, score: c.examScore }))
      }
      const patch = {
        level: next,
        courses: [],
        pace: null,
        paceStartedAt: null,
        programme: null,
        levelHistory: [...(Array.isArray(profile?.levelHistory) ? profile.levelHistory : []), entry]
      }
      // A student who never gave a CGPA gets the one their exams have earned so far.
      if (typeof profile?.cgpa !== 'number' && gpa !== null) patch.cgpa = gpa
      await setDoc(doc(db, 'users', user.uid), patch, { merge: true })
      await refreshProfile()
      navigate('/')
    } catch {
      setError('We could not save your promotion. Check your internet connection and try again.')
      setBusy(false)
    }
  }

  return (
    <div className="max-w-[720px] mx-auto px-5 sm:px-7 py-12" data-testid="promotion-page">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">{level} level</div>
      <h1 className="font-display text-2xl font-semibold mb-2">{next ? `Your way to ${next} level` : 'Your final level'}</h1>
      <p className="text-sm text-graphite/65 mb-6">
        Pass every topic test ({'50%'} or more) to open a course's exam. Pass the exam ({EXAM_PASS_SCORE} or more out of 100) to clear the course. Clear all your courses to move up.
      </p>

      <div className="space-y-2 mb-6">
        {s.courses.map((c) => {
          const st = STAGE[c.stage]
          return (
            <Link key={c.code} to={`/course/${c.code}`} className="press flex items-center justify-between gap-3 bg-white border border-line rounded-lg px-4 py-3.5" data-testid={`promo-${c.code}`}>
              <div>
                <div className="font-mono text-xs text-cobalt-deep font-medium">{displayCode(c.code)}</div>
                <div className="text-sm font-medium">{c.title || c.code}</div>
                {c.hasContent && <div className="text-[11px] text-graphite/50 mt-0.5">{c.topicsPassed} of {c.topicsTotal} topics passed{c.examScore !== null ? ` · exam ${c.examScore}/100 (${scoreToGrade(c.examScore).letter})` : ''}</div>}
              </div>
              <span className={`text-sm font-medium whitespace-nowrap ${st.tone}`}>{st.text}</span>
            </Link>
          )
        })}
      </div>

      {p.pending > 0 && <p className="text-xs text-graphite/55 mb-5">{p.pending} of your courses {p.pending === 1 ? 'has' : 'have'} no notes yet. {p.pending === 1 ? 'It does' : 'They do'} not hold you back.</p>}
      {gpa !== null && <p className="text-sm mb-5">Your GPA from the exams so far: <span className="font-semibold">{gpa.toFixed(2)}</span> / 5.00</p>}
      {error && <div className="text-sm text-rose mb-3" role="alert">{error}</div>}

      {p.eligible && next && !profile?.completedAt && (
        <div className="space-y-3">
          <button onClick={promote} disabled={busy} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="promote">
            {busy ? 'Saving…' : `Move up to ${next} level`}
          </button>
          {level === 500 && (
            <button onClick={finishHere} disabled={busy} className="press w-full border border-line bg-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="finish-here">
              My programme ends at 500 level
            </button>
          )}
        </div>
      )}
      {p.eligible && (!next || profile?.completedAt) && (
        <div className="bg-mint-pale border border-mint/30 rounded-2xl p-5 text-sm" data-testid="final-level">
          You have passed every course of the last level. Certificates and degrees are coming; we will tell you here when they open.
        </div>
      )}
      {!p.eligible && (
        <Link to="/" className="text-cobalt font-medium text-sm">← Back to your dashboard</Link>
      )}
    </div>
  )
}
