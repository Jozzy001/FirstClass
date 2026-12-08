import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { PROGRAMMES_ENABLED, programmesFor } from '../data/programmes.js'
import { cleanDepartment, DEPARTMENT_SUGGESTIONS, MAX_DEPARTMENT_LENGTH } from '../data/departments.js'

// University of Benin faculties and schools (source: waeup.uniben.edu/faculties).
const FACULTIES = [
  'Agriculture',
  'Arts',
  'Basic Clinical Sciences',
  'Basic Medical Sciences',
  'Dentistry',
  'Education',
  'Engineering',
  'Environmental Sciences',
  'Law',
  'Life Sciences',
  'Management Sciences',
  'Medicine',
  'Pharmacy',
  'Physical Sciences',
  'Social Sciences',
  'Veterinary Medicine',
  'Vocational and Technical Education'
]

export default function PickFaculty() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [department, setDepartment] = useState(profile?.department || '')

  async function handleContinue() {
    if (!selected || !user) return
    setSaving(true)
    // Department is for information only (it never changes the course list). Changing faculty clears the old one.
    const dept = cleanDepartment(department)
    const patch = { faculty: selected, department: dept || (selected === profile?.faculty ? profile?.department || null : null), programme: null }
    await setDoc(doc(db, 'users', user.uid), patch, { merge: true })
    await refreshProfile()
    navigate(programmesFor(selected).length ? '/pick-programme' : '/add-courses')
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[480px]">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">
          Step 1 of {PROGRAMMES_ENABLED ? 3 : 2}
        </div>
        <h1 className="font-display text-2xl font-semibold mb-2">What's your faculty?</h1>
        <p className="text-graphite/60 text-sm mb-7">
          This helps us show you the right courses. You can change this later.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          {FACULTIES.map((faculty) => (
            <button
              key={faculty}
              onClick={() => setSelected(faculty)}
              className={`press flex items-center justify-between gap-2 text-left border rounded-lg px-4 py-3.5 text-sm font-medium transition-colors ${
                selected === faculty
                  ? 'border-cobalt bg-cobalt-pale text-cobalt-deep'
                  : 'border-line bg-white hover:border-cobalt/50'
              }`}
            >
              <span>{faculty}</span>
              {selected === faculty && <span className="pop-now text-cobalt" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>

        {selected && (
          <label className="block mb-8" data-testid="department-field">
            <span className="text-sm font-medium block mb-1.5">Your department <span className="text-graphite/50 font-normal">(optional)</span></span>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              list="department-suggestions"
              maxLength={MAX_DEPARTMENT_LENGTH}
              placeholder="Type it, or pick from the suggestions"
              className="w-full border border-line rounded px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-cobalt"
              data-testid="department-input"
              autoComplete="off"
            />
            <datalist id="department-suggestions">
              {(DEPARTMENT_SUGGESTIONS[selected] || []).map((d) => <option key={d} value={d} />)}
            </datalist>
            <span className="text-xs text-graphite/50 block mt-1.5">Just so we know who we're building for. It doesn't change your courses.</span>
          </label>
        )}

        <button
          onClick={handleContinue}
          disabled={!selected || saving}
          className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40"
        >
          {saving ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
