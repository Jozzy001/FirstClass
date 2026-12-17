import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, displayCode } from '../data/courseData.js'
import { GRADE_POINTS, describeGpa, projectedCgpa, requiredGpa, semesterGpa } from '../lib/gpaPlan.js'

const num = (v) => (String(v).trim() === '' ? NaN : Number(v))

export default function GpaPlanner() {
  const { profile } = useAuth()
  const [rows, setRows] = useState(() =>
    (profile?.courses || []).map((c) => ({ id: c, name: displayCode(c), units: getCourse(c)?.creditUnits ?? '', grade: '' }))
  )
  const [extra, setExtra] = useState(0)
  const [cgpa, setCgpa] = useState(typeof profile?.cgpa === 'number' ? String(profile.cgpa) : '')
  const [unitsDone, setUnitsDone] = useState('')
  const [target, setTarget] = useState('')

  const sem = useMemo(() => semesterGpa(rows), [rows])
  const setRow = (i, patch) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)))

  const c = num(cgpa), done = num(unitsDone), tg = num(target)
  const plannedUnits = rows.reduce((n, r) => n + (Number(r.units) > 0 ? Number(r.units) : 0), 0)
  const inputsOk = c >= 0 && c <= 5 && done >= 0 && tg > 0 && tg <= 5
  const need = inputsOk && plannedUnits > 0 ? requiredGpa({ cgpa: c, unitsDone: done, unitsNew: plannedUnits, target: tg }) : null
  const after = sem.gpa !== null && c >= 0 && c <= 5 && done >= 0 ? projectedCgpa({ cgpa: c, unitsDone: done, semGpa: sem.gpa, unitsNew: sem.units }) : null

  return (
    <div className="max-w-[720px] mx-auto px-5 sm:px-7 py-12" data-testid="gpa-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-2">GPA and target planner</h1>
      <p className="text-sm text-graphite/65 mb-6">Pick the grade you expect in each course to see your GPA. Then set a target CGPA to see what you need to score.</p>

      <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-5">
        <h2 className="font-display text-lg font-semibold mb-3">This semester</h2>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={r.id + i} className="grid grid-cols-[1fr_64px_84px] gap-2 items-center">
              <input value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} aria-label="Course" className="border border-line rounded px-3 py-2.5 text-sm" />
              <input value={r.units} onChange={(e) => setRow(i, { units: e.target.value })} inputMode="numeric" aria-label="Credit units" placeholder="Units" className="border border-line rounded px-2 py-2.5 text-sm text-center" data-testid={`gpa-units-${i}`} />
              <select value={r.grade} onChange={(e) => setRow(i, { grade: e.target.value })} aria-label="Expected grade" className="border border-line rounded px-2 py-2.5 text-sm bg-white" data-testid={`gpa-grade-${i}`}>
                <option value="">Grade</option>
                {Object.keys(GRADE_POINTS).map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          ))}
        </div>
        <button onClick={() => { setRows((r) => [...r, { id: `x${extra}`, name: '', units: '', grade: '' }]); setExtra((n) => n + 1) }} className="press text-sm text-cobalt font-medium mt-3 py-2" data-testid="gpa-add">+ Add a course</button>
        <div className="mt-3 pt-3 border-t border-line flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-graphite/60">{sem.units} unit{sem.units === 1 ? '' : 's'} counted</span>
          <span>Semester GPA: <strong className="font-display text-lg" data-testid="gpa-result">{sem.gpa === null ? '–' : sem.gpa.toFixed(2)}</strong> / 5.00</span>
        </div>
      </section>

      <section className="bg-white border border-line rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold mb-3">Reach a target CGPA</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="text-sm">Current CGPA<input value={cgpa} onChange={(e) => setCgpa(e.target.value)} inputMode="decimal" placeholder="3.45" className="mt-1 w-full border border-line rounded px-3 py-2.5 text-sm" data-testid="gpa-cgpa" /></label>
          <label className="text-sm">Credit units so far<input value={unitsDone} onChange={(e) => setUnitsDone(e.target.value)} inputMode="numeric" placeholder="36" className="mt-1 w-full border border-line rounded px-3 py-2.5 text-sm" data-testid="gpa-done" /></label>
          <label className="text-sm">Target CGPA<input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="decimal" placeholder="4.00" className="mt-1 w-full border border-line rounded px-3 py-2.5 text-sm" data-testid="gpa-target" /></label>
        </div>
        <p className="text-xs text-graphite/50 mt-2">For a fresh start with no results yet, enter 0 for both CGPA and units. The semester above ({plannedUnits} units) is the one you are planning.</p>
        {after !== null && <p className="text-sm mt-4" data-testid="gpa-after">If you get the grades above, your CGPA becomes <strong>{after.toFixed(2)}</strong>.</p>}
        {need && (
          <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${need.possible ? 'bg-cobalt-pale' : 'bg-flame-pale'}`} data-testid="gpa-need">
            {need.already
              ? 'You have already reached this target. Even a low semester will not drop you below it.'
              : need.possible
                ? <>You need a GPA of <strong>{need.needed.toFixed(2)}</strong> this semester, which is {describeGpa(need.needed)}.</>
                : <>You would need <strong>{need.needed.toFixed(2)}</strong>, and the top is 5.00, so this target cannot be reached in one semester. Try a lower target, or plan for two semesters.</>}
          </div>
        )}
      </section>
    </div>
  )
}
