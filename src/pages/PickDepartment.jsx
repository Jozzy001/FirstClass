import React, { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import DepartmentNote from '../components/DepartmentNote.jsx'
import { DEPARTMENT_PICKER, matchEngineeringDepartment } from '../data/engineeringDepartments.js'
import { cleanDepartment, MAX_DEPARTMENT_LENGTH } from '../data/departments.js'
import { effectiveLevel } from '../lib/campus.js'

// After the faculty: the student picks their department and reads a short note on it.
// A department that is not in the list can always be typed in.
export default function PickDepartment() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const list = DEPARTMENT_PICKER[profile?.faculty]
  const saved = matchEngineeringDepartment(profile?.department)
  const [selected, setSelected] = useState(saved ? saved.id : null)
  const [other, setOther] = useState(!saved && profile?.department ? true : false)
  const [typed, setTyped] = useState(!saved ? profile?.department || '' : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  if (profile && !list) return <Navigate to="/pick-faculty" replace />

  const chosen = list && selected ? list.find((d) => d.id === selected) : null
  const value = other ? cleanDepartment(typed) : chosen ? chosen.name : ''

  async function go(dept) {
    if (!user) return
    setSaving(true)
    setError(null)
    try {
      await setDoc(doc(db, 'users', user.uid), { department: dept || null, programme: null }, { merge: true })
      await refreshProfile()
      navigate(effectiveLevel(profile) > 100 ? '/level-soon' : '/add-courses')
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-paper px-6 py-14">
      <div className="max-w-[720px] mx-auto">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">Step 3 of 5</div>
        <h1 className="font-display text-2xl font-semibold mb-2">What's your department?</h1>
        <p className="text-graphite/60 text-sm mb-6">
          Faculty of {profile?.faculty}. All engineering students share the same 100 level core courses, so the courses you add next are the same whichever department you pick.
        </p>

        <div className="grid grid-cols-1 gap-3 mb-3" data-testid="department-list">
          {(list || []).map((d) => (
            <React.Fragment key={d.id}>
            <button
              onClick={() => { setSelected(d.id); setOther(false) }}
              className={`press flex items-center justify-between gap-2 text-left border-2 rounded-xl px-4 py-3.5 text-sm font-medium transition-colors ${
                !other && selected === d.id ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white hover:border-cobalt/50'
              }`}
              data-testid={`dept-${d.id}`}
              aria-pressed={!other && selected === d.id}
            >
              <span>{d.name}</span>
              {!other && selected === d.id && <span className="pop-now text-cobalt" aria-hidden="true">✓</span>}
            </button>
            {!other && selected === d.id && <DepartmentNote dept={d} />}
            </React.Fragment>
          ))}
        </div>

        <button
          onClick={() => { setOther(true); setSelected(null) }}
          aria-pressed={other}
          className={`press w-full text-left border-2 rounded-xl px-4 py-3.5 text-sm font-medium mt-3 ${other ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white hover:border-cobalt/50'}`}
          data-testid="dept-other"
        >
          My department is not listed
        </button>
        {other && (
          <label className="block mt-3" data-testid="dept-other-field">
            <span className="text-sm font-medium block mb-1.5">Type your department</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={MAX_DEPARTMENT_LENGTH}
              placeholder="For example Water Resources Engineering"
              className="w-full border border-line rounded px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-cobalt"
              data-testid="dept-other-input"
              autoComplete="off"
            />
          </label>
        )}

        {error && <div className="text-sm text-rose mt-4" role="alert">{error}</div>}

        <button onClick={() => go(value)} disabled={!value || saving} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40 mt-6" data-testid="dept-continue">
          {saving ? 'Saving…' : 'Continue'}
        </button>
        <button onClick={() => go(null)} disabled={saving} className="press w-full text-sm text-graphite/55 py-3 mt-1" data-testid="dept-skip">Skip for now</button>
      </div>
    </div>
  )
}
