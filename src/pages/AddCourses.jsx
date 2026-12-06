import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { GET101 } from '../data/get101_meta.js'

// Placeholder catalog — swap for a Firestore `courses` query, filtered
// by the student's faculty (with an option to add courses outside it,
// since some students take cross-faculty electives).
const COURSE_CATALOG = [
  { code: 'MTH101', title: 'Algebra and Trigonometry', faculty: 'Sciences' },
  { code: 'MTH103', title: 'Vectors, Geometry and Dynamics', faculty: 'Sciences' },
  { code: 'BOT101', title: 'Introduction to Plant Biology I', faculty: 'Sciences' },
  { code: 'BIO101', title: 'Introductory Biology', faculty: 'Sciences' },
  { code: 'ZOO101', title: 'Functional Zoology', faculty: 'Sciences' },
  { code: 'CSC101', title: 'Introduction to Computing', faculty: 'Sciences' },
  { code: 'CSC102', title: 'Programming Essentials', faculty: 'Sciences' },
  { code: 'STA112', title: 'Probability I', faculty: 'Sciences' },
  { code: 'GST101', title: 'Use of English and Library', faculty: 'General Studies' },
  { code: 'GST102', title: 'Nigerian Peoples and Culture', faculty: 'General Studies' },
  { code: 'GST122', title: 'Nigerian Peoples and Culture', faculty: 'General Studies' },
  { code: 'GST123', title: 'History and Philosophy of Science and Technology', faculty: 'General Studies' },
  { code: 'PHY101', title: 'General Physics I', faculty: 'Sciences' },
  { code: 'PHY102', title: 'General Physics II — Electricity, Magnetism & Modern Physics', faculty: 'Sciences' },
  { code: 'CHM101', title: 'General Chemistry I', faculty: 'Sciences' },
  { code: 'CHM111', title: 'General Chemistry I', faculty: 'Sciences', dept: 'Chemistry · 1st semester' },
  { code: 'CHM122', title: 'General Chemistry II', faculty: 'Sciences', dept: 'Chemistry · 2nd semester' },
  { code: 'ENG102', title: 'Engineering Drawing', faculty: 'Engineering' },
  { code: 'GST121', title: 'Peace and Conflict Resolution', faculty: 'General Studies' },
  { code: 'EDF101', title: 'History of Education', faculty: 'Education' },
  { code: 'GST124', title: 'Philosophy and Logic', faculty: 'General Studies' },
  { code: 'MTH102', title: 'Calculus', faculty: 'Sciences' },
  { code: GET101.code, title: GET101.title, faculty: GET101.faculty, dept: GET101.dept },
  // Actuarial Science, 100 level (GST112 shares GST102's content; the others are to be added)
  { code: 'GST111', title: 'Communication in English', faculty: 'General Studies', dept: 'Actuarial Science · 1st semester' },
  { code: 'GST112', title: 'Nigerian Peoples and Culture', faculty: 'General Studies', dept: 'Actuarial Science · 1st semester' },
  { code: 'AMS101', title: 'Principles of Management', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'AMS102', title: 'Basic Mathematics', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'FIN103', title: 'Computing for Data Analysis', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'ACC101', title: 'Introduction to Financial Accounting I', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'ECO101', title: 'Principles of Economics I', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'ACS104', title: 'Elements of Actuarial Statistics', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'ACS101', title: 'Introduction to Actuarial Science', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'ACS102', title: 'Basic Mathematics for Actuarial Science', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'ACC102', title: 'Introduction to Financial Accounting II', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'ECO102', title: 'Principles of Economics II', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'FIN101', title: 'Introduction to Finance', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'AMS103', title: 'Introduction to Computer', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'AMS104', title: 'Project Management', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' }
]

export default function AddCourses() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set(profile?.courses || []))
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return COURSE_CATALOG
    return COURSE_CATALOG.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.dept || '').toLowerCase().includes(q)
    )
  }, [query])

  function toggle(code) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(code) ? next.delete(code) : next.add(code)
      return next
    })
  }

  async function handleFinish() {
    if (!user) return
    setSaving(true)
    await setDoc(doc(db, 'users', user.uid), { courses: Array.from(selected) }, { merge: true })
    await refreshProfile()
    navigate('/')
  }

  return (
    <div className="min-h-[100dvh] bg-paper px-6 py-16">
      <div className="max-w-[640px] mx-auto">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">
          Step 2 of 2
        </div>
        <h1 className="font-display text-2xl font-semibold mb-2">Add your courses</h1>
        <p className="text-graphite/60 text-sm mb-6">
          Search and add the courses you're offering this session. You can add more later.
        </p>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by course code or title…"
          className="w-full border border-line rounded px-4 py-3 text-sm mb-5 focus:outline-none focus:border-cobalt bg-white"
        />

        <div className="space-y-2 mb-8">
          {filtered.map((course) => {
            const isSelected = selected.has(course.code)
            return (
              <button
                key={course.code}
                onClick={() => toggle(course.code)}
                className={`press w-full flex items-center justify-between border rounded-lg px-4 py-3.5 text-left transition-colors ${
                  isSelected ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white hover:border-cobalt/50'
                }`}
              >
                <div>
                  <div className="font-mono text-xs text-cobalt-deep font-medium mb-0.5">{course.code}</div>
                  <div className="text-sm font-medium">{course.title}</div>
                  {course.dept && <div className="text-[11px] text-graphite/50 mt-0.5">{course.dept}</div>}
                  {!getCourse(course.code) && (
                    <div className="text-[11px] text-graphite/50 mt-0.5">Content coming soon</div>
                  )}
                </div>
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                    isSelected ? 'bg-cobalt border-cobalt text-white pop-now' : 'border-line text-transparent'
                  }`}
                >
                  ✓
                </div>
              </button>
            )
          })}
          {filtered.length === 0 && (
            <div className="text-sm text-graphite/50 text-center py-8">No courses match "{query}"</div>
          )}
        </div>

        <button
          onClick={handleFinish}
          disabled={selected.size === 0 || saving}
          className="w-full bg-cobalt text-white py-3 rounded font-medium text-sm disabled:opacity-40"
        >
          {saving ? 'Saving…' : `Continue with ${selected.size} course${selected.size === 1 ? '' : 's'}`}
        </button>
      </div>
    </div>
  )
}
