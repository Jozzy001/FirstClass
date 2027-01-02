import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { hasDepartmentPicker } from '../data/engineeringDepartments.js'
import { GET101 } from '../data/get101_meta.js'
import { entryOf, getProgramme, programmesFor } from '../data/programmes.js'

// Placeholder catalog — swap for a Firestore `courses` query, filtered
// by the student's faculty (with an option to add courses outside it,
// since some students take cross-faculty electives).
const COURSE_CATALOG = [
  // ---- Courses with content. `dept` says which 100 level lists carry the course (UNIBEN Kofa portal and
  // faculty prospectus screenshots); `units` is only used here while a course has no content yet (once it does,
  // creditUnits in courseData.js is used).
  { code: 'MTH101', title: 'Elementary Mathematics I (Algebra and Trigonometry)', faculty: 'Sciences', dept: 'Life Sciences, Engineering, Industrial Mathematics, Industrial Physics · 1st semester' },
  { code: 'MTH103', title: 'Elementary Mathematics III (Vectors, Geometry and Dynamics)', faculty: 'Sciences', dept: 'Engineering · 2nd semester; Industrial Mathematics · 1st semester; Industrial Physics · 2nd semester' },
  { code: 'BOT101', title: 'Introduction to Plant Biology I', faculty: 'Sciences' },
  { code: 'BIO101', title: 'General Biology I', faculty: 'Sciences', dept: 'Life Sciences · 1st semester' },
  { code: 'ZOO101', title: 'The Mammalian Body', faculty: 'Sciences', dept: 'Life Sciences · 1st semester' },
  { code: 'COS101', title: 'Introduction to Computing Sciences', faculty: 'Sciences', dept: 'Life Sciences, Industrial Mathematics, Industrial Physics · 1st semester' },
  { code: 'COS102', title: 'Problem Solving', faculty: 'Sciences', dept: 'Industrial Physics · 1st semester' },
  { code: 'STA112', title: 'Introduction to Statistics and Probability', faculty: 'Sciences', dept: 'Industrial Mathematics · 1st semester' },
  { code: 'STA112', id: 'STA112~ENG', title: 'Probability I', faculty: 'Engineering', dept: 'Engineering · 1st semester', units: 3 },
  { code: 'BOT102', title: 'Introductory Botany', faculty: 'Sciences', dept: 'Life Sciences · 2nd semester', units: 2 },
  // Industrial Mathematics' own COS102: same code as "Problem Solving" but a different course, so it has its own id.
  { code: 'COS102', id: 'COS102~IMT', title: 'Introduction to Software Packages', faculty: 'Sciences', dept: 'Industrial Mathematics · 2nd semester · Elective', units: 3 },
  { code: 'MTH104', title: 'Elementary Mechanics I', faculty: 'Sciences', dept: 'Industrial Mathematics · 2nd semester', units: 2 },
  { code: 'PHY106', title: 'Atomic and Nuclear Physics I', faculty: 'Sciences', dept: 'Industrial Physics · 2nd semester', units: 2 },
  { code: 'STA121', title: 'Statistical Inference I', faculty: 'Sciences', dept: 'Industrial Physics · 2nd semester', units: 2 },
  { code: 'STA122', title: 'Statistical Computing', faculty: 'Sciences', dept: 'Industrial Physics · 2nd semester', units: 2 },
  { code: 'IMT101', title: 'Scientific Computing', faculty: 'Sciences', dept: 'Industrial Mathematics · 2nd semester', units: 1 },
  { code: 'GST101', title: 'Use of English and Library', faculty: 'General Studies' },
  { code: 'GST102', title: 'Nigerian Peoples and Culture', faculty: 'General Studies' },
  { code: 'GST122', title: 'Nigerian Peoples and Culture', faculty: 'General Studies' },
  { code: 'GST123', title: 'History and Philosophy of Science and Technology', faculty: 'General Studies' },
  { code: 'PHY101', title: 'General Physics I', faculty: 'Sciences', dept: 'Life Sciences, Engineering, Industrial Mathematics, Industrial Physics · 1st semester' },
  { code: 'PHY102', title: 'General Physics II', faculty: 'Sciences', dept: 'Life Sciences, Engineering, Industrial Physics · 2nd semester' },
  { code: 'PHY103', title: 'General Physics III', faculty: 'Sciences', dept: 'Engineering, Industrial Mathematics, Industrial Physics · 1st semester' },
  { code: 'PHY104', title: 'General Physics IV', faculty: 'Sciences', dept: 'Engineering, Industrial Physics · 1st semester' },
  { code: 'CHM101', title: 'General Chemistry I', faculty: 'Sciences', dept: 'Life Sciences, Engineering, Industrial Physics · 1st semester' },
  { code: 'CHM107', title: 'General Chemistry Practical I', faculty: 'Sciences', dept: 'Life Sciences, Industrial Physics · 1st semester' },
  { code: 'CHM111', title: 'General Chemistry I', faculty: 'Sciences', dept: 'Chemistry · 1st semester' },
  { code: 'CHM113', title: 'Organic Chemistry Practical', faculty: 'Sciences', dept: 'Chemistry · 1st semester', units: 1 },
  { code: 'CHM122', title: 'General Chemistry II', faculty: 'Sciences', dept: 'Chemistry · 2nd semester' },
  { code: 'GST121', title: 'Peace and Conflict Resolution', faculty: 'General Studies' },
  { code: 'EDF101', title: 'History of Education', faculty: 'Education' },
  { code: 'GST124', title: 'Philosophy and Logic', faculty: 'General Studies' },
  { code: 'MTH102', title: 'Elementary Mathematics II (Calculus)', faculty: 'Sciences', dept: 'Engineering · 1st semester; Life Sciences · 2nd semester; Industrial Mathematics · 2nd semester; Industrial Physics · 1st semester' },
  { code: GET101.code, title: GET101.title, faculty: GET101.faculty, dept: GET101.dept },
  { code: 'GST111', title: 'Communication in English I', faculty: 'General Studies', dept: 'All 100 level departments · 1st semester' },
  { code: 'GST112', title: 'Nigerian Peoples and Culture', faculty: 'General Studies', dept: 'All 100 level departments · 1st semester' },

  // ---- Life Sciences, 100 level (content coming soon)
  { code: 'BIO107', title: 'General Biology Practical I', faculty: 'Sciences', dept: 'Life Sciences · 1st semester', units: 1 },
  { code: 'BIO102', title: 'General Biology II', faculty: 'Sciences', dept: 'Life Sciences · 2nd semester', units: 2 },
  { code: 'BIO108', title: 'General Biology Practical II', faculty: 'Sciences', dept: 'Life Sciences · 2nd semester', units: 1 },
  { code: 'CHM102', title: 'Organic Chemistry', faculty: 'Sciences', dept: 'Life Sciences, Engineering, Industrial Physics · 2nd semester', units: 2 },
  { code: 'CHM108', title: 'General Chemistry Practical II', faculty: 'Sciences', dept: 'Life Sciences, Industrial Physics · 2nd semester', units: 1 },
  { code: 'ZOO102', title: 'Animal Diversity', faculty: 'Sciences', dept: 'Life Sciences · 2nd semester', units: 2 },
  { code: 'PHY107', title: 'General Physics Practical I', faculty: 'Sciences', dept: 'Life Sciences, Industrial Physics · 1st semester', units: 1 },
  { code: 'PHY108', title: 'General Physics Practical II', faculty: 'Sciences', dept: 'Life Sciences, Industrial Physics · 2nd semester', units: 1 },

  // ---- Engineering, 100 level: general courses only. Practicals, drawing and departmental courses are deliberately not listed.
  // Engineering's MTH104 is Elementary Mathematics IV; Industrial Mathematics' MTH104 is Elementary Mechanics I (different faculties,
  // different course), so Engineering's has its own id.
  { code: 'MTH104', id: 'MTH104~ENG', title: 'Elementary Mathematics IV', faculty: 'Engineering', dept: 'Engineering · 2nd semester', units: 2 },

  // ---- Accounting (Faculty of Management Sciences prospectus) and Actuarial Science, 100 level
  { code: 'AMS101', title: 'Principles of Management', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 1st semester', units: 2 },
  { code: 'AMS102', title: 'Basic Mathematics', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 1st semester', units: 2 },
  { code: 'ACC101', title: 'Introduction to Financial Accounting I', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 1st semester', units: 3 },
  { code: 'BUA101', title: 'Introduction to Business I', faculty: 'Management Sciences', dept: 'Accounting · 1st semester', units: 2 },
  { code: 'ECO101', title: 'Principles of Economics I', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 1st semester', units: 2 },
  { code: 'FIN103', title: 'Computing for Data Analysis', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'ACS104', title: 'Elements of Actuarial Statistics', faculty: 'Management Sciences', dept: 'Actuarial Science · 1st semester' },
  { code: 'AMS103', title: 'Introduction to Computing', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 2nd semester', units: 2 },
  { code: 'AMS104', title: 'Principles of Project Management', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 2nd semester', units: 2 },
  { code: 'AMS201', title: 'Project Analysis and Evaluation', faculty: 'Management Sciences', dept: 'Accounting · code to be confirmed', units: 2 },
  { code: 'ACC102', title: 'Introduction to Financial Accounting II', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 2nd semester', units: 3 },
  { code: 'ACC104', title: 'Descriptive Statistics', faculty: 'Management Sciences', dept: 'Accounting · 2nd semester', units: 3 },
  { code: 'BUA102', title: 'Introduction to Business II', faculty: 'Management Sciences', dept: 'Accounting · 2nd semester', units: 2 },
  { code: 'ECO102', title: 'Principles of Economics II', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 2nd semester', units: 2 },
  { code: 'FIN101', title: 'Introduction to Finance', faculty: 'Management Sciences', dept: 'Accounting, Actuarial Science · 2nd semester', units: 3 },
  { code: 'ACS101', title: 'Introduction to Actuarial Science', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' },
  { code: 'ACS102', title: 'Basic Mathematics for Actuarial Science', faculty: 'Management Sciences', dept: 'Actuarial Science · 2nd semester' }
]

function unitsOf(course) {
  const n = course.overrideUnits ?? getCourse(course.code)?.creditUnits ?? course.units
  return typeof n === 'number' ? n : null
}

export default function AddCourses() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set(profile?.courses || []))
  const [saving, setSaving] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const programme = getProgramme(profile?.programme)
  const canPickProgramme = !programme && profile?.programme !== 'none' && programmesFor(profile?.faculty).length > 0

  // In department mode the list is the department's own: its codes, titles, units, semesters and core/elective.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (c) =>
      !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || (c.dept || '').toLowerCase().includes(q)
    if (programme && !showAll) {
      return programme.courses
        .map(entryOf)
        .map((e) => {
          const base = COURSE_CATALOG.find((c) => c.code === e.code) || {}
          return {
            id: e.id,
            code: e.code,
            title: e.title || base.title || e.code,
            units: e.units ?? base.units,
            overrideUnits: e.units,
            dept: `${e.sem === 1 ? '1st' : '2nd'} semester · ${e.status === 'E' ? 'Elective' : 'Core'}`,
            sem: e.sem
          }
        })
        .filter(match)
    }
    return COURSE_CATALOG.filter(match).map((c) => ({ ...c, id: c.id || c.code }))
  }, [query, programme, showAll])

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
    navigate(profile?.pace ? '/' : '/pick-pace')
  }

  return (
    <div className="min-h-[100dvh] bg-paper px-6 py-16">
      <div className="max-w-[640px] mx-auto">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">
          {programmesFor(profile?.faculty).length || hasDepartmentPicker(profile?.faculty) ? 'Step 4 of 5' : 'Step 3 of 4'}
        </div>
        <h1 className="font-display text-2xl font-semibold mb-2">Add your courses</h1>
        <p className="text-graphite/60 text-sm mb-6">
          Search and add the courses you're offering this session. You can add more later.
        </p>

        {programme && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-sm" data-testid="programme-bar">
            <span>
              <span className="text-graphite/60">Your department: </span>
              <span className="font-medium">{programme.name}</span>
            </span>
            <span className="flex gap-3">
              <button onClick={() => setShowAll((v) => !v)} className="text-cobalt font-medium" data-testid="show-all-toggle">
                {showAll ? 'Back to my department list' : 'Show all courses'}
              </button>
              <Link to="/pick-programme" className="text-cobalt font-medium">Change</Link>
            </span>
          </div>
        )}
        {canPickProgramme && (
          <div className="rounded-lg border border-cobalt/30 bg-cobalt-pale text-sm px-4 py-3 mb-4" data-testid="programme-nudge">
            Pick your department to see your exact course list.{' '}
            <Link to="/pick-programme" className="text-cobalt font-medium">Choose department</Link>
          </div>
        )}

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by course code or title…"
          className="w-full border border-line rounded px-4 py-3 text-sm mb-5 focus:outline-none focus:border-cobalt bg-white"
        />

        <div className="space-y-2 mb-8">
          {filtered.map((course) => {
            const isSelected = selected.has(course.id)
            return (
              <button
                key={course.id}
                onClick={() => toggle(course.id)}
                className={`press w-full flex items-center justify-between border-2 rounded-xl px-4 py-3.5 text-left transition-colors ${
                  isSelected ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white hover:border-cobalt/50'
                }`}
              >
                <div>
                  <div className="font-mono text-xs text-cobalt-deep font-medium mb-0.5">{course.code}</div>
                  <div className="text-sm font-medium">{course.title}</div>
                  {(course.dept || unitsOf(course) != null) && (
                    <div className="text-[11px] text-graphite/50 mt-0.5">
                      {[course.dept, unitsOf(course) != null ? `${unitsOf(course)} unit${unitsOf(course) === 1 ? '' : 's'}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                  {!getCourse(course.id) && (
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
