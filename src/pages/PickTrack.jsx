import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import UniversityField from '../components/UniversityField.jsx'

// First step after sign-up: what are you studying for? JAMB and Post-UTME students go straight to /jamb.
// University students carry on to level, faculty and courses. Existing accounts have no track and stay as they are.
const OPTIONS = [
  { id: 'jamb', title: 'JAMB (UTME)', text: 'Lessons, past questions and timed mock exams for the exam that gets you in, with a live countdown.' },
  { id: 'postutme', title: 'Post-UTME', text: 'Your school\'s own screening exam. Practise by subject, find your weak areas and watch yourself improve.' },
  { id: 'university', title: 'University', text: 'Study your own courses, test yourself and track your CGPA from 100 level up.' }
]

export default function PickTrack() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [choice, setChoice] = useState(profile?.track || null)
  const [university, setUniversity] = useState(profile?.university || '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleContinue() {
    if (!choice || !user) return
    setError(null)
    const school = university.trim().replace(/\s+/g, ' ')
    if (choice === 'postutme' && school.length < 3) return setError('Type the university you are applying to so we can prepare you for it.')
    setSaving(true)
    try {
      await setDoc(doc(db, 'users', user.uid), choice === 'postutme' ? { track: choice, university: school } : { track: choice }, { merge: true })
      await refreshProfile()
      navigate(choice === 'jamb' ? '/jamb' : choice === 'postutme' ? '/postutme' : '/pick-level')
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[480px]">
        <h1 className="font-display text-2xl font-semibold mb-2">What are you studying for?</h1>
        <p className="text-graphite/60 text-sm mb-7">Pick one now. You can switch any time.</p>
        <div className="space-y-3 mb-8" role="radiogroup" aria-label="What are you studying for">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              role="radio"
              aria-checked={choice === o.id}
              onClick={() => setChoice(o.id)}
              data-testid={`track-${o.id}`}
              className={`press w-full text-left border rounded-lg p-5 transition-colors ${choice === o.id ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white hover:border-cobalt/50'}`}
            >
              <div className="font-display text-[17px] font-semibold">{o.title}</div>
              <div className="text-[13.5px] text-graphite/60 mt-1">{o.text}</div>
            </button>
          ))}
        </div>
        {choice === 'postutme' && (
          <div className="mb-6 -mt-3 bg-white border border-line rounded-lg p-4" data-testid="university-box">
            <UniversityField value={university} onChange={setUniversity} data-testid="university-input" />
          </div>
        )}
        {error && <p className="text-sm text-rose mb-4" role="alert">{error}</p>}
        <button
          onClick={handleContinue}
          disabled={!choice || saving}
          data-testid="track-continue"
          className="press w-full bg-cobalt text-white py-3.5 rounded font-medium disabled:opacity-40"
        >
          {saving ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
