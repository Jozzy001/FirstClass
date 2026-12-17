import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getCampusState } from '../lib/campusState.js'
import { PACES } from '../lib/campus.js'

// The student chooses how fast to study. The plan on the dashboard then tells them if they are on track.
export default function PickPace() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const state = getCampusState(profile)
  const [selected, setSelected] = useState(profile?.pace || 'steady')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const changing = !!profile?.pace

  async function handleContinue() {
    if (!user) return
    setSaving(true)
    try {
      await setDoc(doc(db, 'users', user.uid), { pace: selected, paceStartedAt: new Date().toISOString() }, { merge: true })
      await refreshProfile()
      navigate('/')
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[480px]">
        {!changing && <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">Last step</div>}
        <h1 className="font-display text-2xl font-semibold mb-2">{changing ? 'Change your study pace' : 'How fast do you want to study?'}</h1>
        <p className="text-graphite/60 text-sm mb-7">
          Your pace sets how long you give yourself to finish your courses{state.totalTopics ? `, ${state.totalTopics} topics in all` : ''}. You can change it any time.
        </p>

        <div className="grid grid-cols-1 gap-3 mb-8" data-testid="pace-list">
          {PACES.map((p) => {
            const perWeek = state.totalTopics ? Math.max(1, Math.ceil(state.totalTopics / p.weeks)) : null
            return (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`press text-left border rounded-lg px-4 py-4 transition-colors ${
                  selected === p.id ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white hover:border-cobalt/50'
                }`}
                data-testid={`pace-${p.id}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold">{p.label}</span>
                  {selected === p.id && <span className="pop-now text-cobalt" aria-hidden="true">✓</span>}
                </div>
                <div className="text-sm text-graphite/65 mt-0.5">{p.blurb}</div>
                {perWeek && <div className="text-xs text-graphite/50 mt-1.5">About {perWeek} topic{perWeek === 1 ? '' : 's'} a week</div>}
              </button>
            )
          })}
        </div>

        {error && <div className="text-sm text-rose mb-4" role="alert">{error}</div>}

        <button onClick={handleContinue} disabled={saving} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="pace-continue">
          {saving ? 'Saving…' : changing ? 'Save pace' : 'Start studying'}
        </button>
      </div>
    </div>
  )
}
