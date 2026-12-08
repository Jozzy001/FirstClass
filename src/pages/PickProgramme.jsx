import React, { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { programmesFor } from '../data/programmes.js'

// Step between faculty and courses: the student picks their department so the course list matches
// the codes, titles, units and semesters their department actually uses.
export default function PickProgramme() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const list = programmesFor(profile?.faculty)
  const [selected, setSelected] = useState(profile?.programme || null)
  const [saving, setSaving] = useState(false)

  if (profile && !list.length) return <Navigate to="/add-courses" replace />

  async function handleContinue() {
    if (!selected || !user) return
    setSaving(true)
    await setDoc(doc(db, 'users', user.uid), { programme: selected }, { merge: true })
    await refreshProfile()
    navigate('/add-courses')
  }

  const options = [...list.map((p) => ({ id: p.id, label: p.name })), { id: 'none', label: 'My department is not listed yet' }]

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[480px]">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">Step 2 of 3</div>
        <h1 className="font-display text-2xl font-semibold mb-2">What's your department?</h1>
        <p className="text-graphite/60 text-sm mb-7">
          Departments use their own course codes, titles and credit units. Pick yours to see your exact list.
          {profile?.faculty ? ` (Faculty of ${profile.faculty})` : ''}
        </p>
        <div className="grid grid-cols-1 gap-3 mb-8" data-testid="programme-list">
          {options.map((o) => (
            <button
              key={o.id}
              onClick={() => setSelected(o.id)}
              className={`press flex items-center justify-between gap-2 text-left border rounded-lg px-4 py-3.5 text-sm font-medium transition-colors ${
                selected === o.id ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white hover:border-cobalt/50'
              }`}
              data-testid={`programme-${o.id}`}
            >
              <span>{o.label}</span>
              {selected === o.id && <span className="pop-now text-cobalt" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
        <button onClick={handleContinue} disabled={!selected || saving} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="programme-continue">
          {saving ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
