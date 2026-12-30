import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { LEVELS, parseCgpa } from '../lib/campus.js'

// First step after sign-up: which level is the student in? Above 100 level they may also give their CGPA (optional).
export default function PickLevel() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [level, setLevel] = useState(profile?.level || null)
  const [cgpa, setCgpa] = useState(typeof profile?.cgpa === 'number' ? String(profile.cgpa) : '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleContinue() {
    if (!level || !user) return
    const parsed = parseCgpa(cgpa)
    if (level > 100 && cgpa.trim() && parsed === null) return setError('Your CGPA must be a number from 0 to 5, for example 3.45. Or leave it empty for now.')
    setError(null)
    setSaving(true)
    try {
      const patch = { level, cgpa: level > 100 ? parsed : null }
      await setDoc(doc(db, 'users', user.uid), patch, { merge: true })
      await refreshProfile()
      navigate('/pick-faculty')
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[480px]">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">Step 1 of 4</div>
        <h1 className="font-display text-2xl font-semibold mb-2">Which level are you in?</h1>
        <p className="text-graphite/60 text-sm mb-7">You start from your own level and move up when you pass your exams.</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3" data-testid="level-list">
          {LEVELS.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`press flex items-center justify-between gap-2 text-left border-2 rounded-xl px-4 py-3.5 text-sm font-medium transition-colors ${
                level === l ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white hover:border-cobalt/50'
              }`}
              data-testid={`level-${l}`}
            >
              <span>{l} level</span>
              {level === l && <span className="pop-now text-cobalt" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>

        <p className="text-xs text-graphite/55 mb-8">Most programmes end at 400 or 500 level. Six-year programmes, such as Medicine and Dentistry, go up to 600 level.</p>

        {level && level > 100 && (
          <label className="block mb-8" data-testid="cgpa-field">
            <span className="text-sm font-medium block mb-1.5">Your current CGPA <span className="text-graphite/50 font-normal">(optional)</span></span>
            <input
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              inputMode="decimal"
              placeholder="For example 3.45"
              className="w-full border border-line rounded px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-cobalt"
              data-testid="cgpa-input"
              autoComplete="off"
            />
            <span className="text-xs text-graphite/50 block mt-1.5">Out of 5.0. You can skip this now, and we will remind you to add it so your records are complete.</span>
          </label>
        )}

        {error && <div className="text-sm text-rose mb-4" role="alert">{error}</div>}

        <button onClick={handleContinue} disabled={!level || saving} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="level-continue">
          {saving ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
