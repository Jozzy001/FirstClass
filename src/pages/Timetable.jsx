import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, displayCode } from '../data/courseData.js'
import { getCourseProgress } from '../lib/progress.js'
import { readJson, writeJson } from '../lib/localJson.js'
import { DAY_NAMES, buildTimetable, fmtTime } from '../lib/timetable.js'

const DEFAULTS = { days: [0, 1, 2, 3, 4], hours: 2, start: 18 }

export default function Timetable() {
  const { user, profile } = useAuth()
  const key = `fc_timetable_v1_${user?.uid || 'guest'}`
  const [s, setS] = useState(() => ({ ...DEFAULTS, ...readJson(key, {}) }))
  const update = (patch) => setS((old) => { const n = { ...old, ...patch }; writeJson(key, n); return n })

  const courses = useMemo(() => {
    return (profile?.courses || []).map((code) => {
      const c = getCourse(code)
      if (!c || !c.topics.length) return null
      const next = getCourseProgress(c).nextTopic
      if (!next) return null // every topic passed: nothing left to schedule
      return { code, weight: typeof c.creditUnits === 'number' && c.creditUnits > 0 ? c.creditUnits : 2, topic: next.title }
    }).filter(Boolean)
  }, [profile])

  const table = useMemo(() => buildTimetable({ days: s.days, minutesPerDay: s.hours * 60, startMinutes: s.start * 60, courses }), [s, courses])
  const toggle = (d) => update({ days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d] })

  return (
    <div className="max-w-[760px] mx-auto px-5 sm:px-7 py-12" data-testid="timetable-page">
      <Link to="/tools" className="no-print text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-2">Study timetable</h1>
      <p className="no-print text-sm text-graphite/65 mb-6">Courses with more credit units get more blocks. Each block is 45 minutes with a 10 minute break, and points you to the next topic you have not finished.</p>

      <section className="no-print bg-white border border-line rounded-2xl p-5 mb-6">
        <div className="text-sm font-medium mb-2">Which days can you study?</div>
        <div className="flex flex-wrap gap-2 mb-4">
          {DAY_NAMES.map((n, d) => (
            <button key={n} onClick={() => toggle(d)} aria-pressed={s.days.includes(d)} data-testid={`tt-day-${d}`}
              className={`press px-3 py-2 rounded-full text-sm border ${s.days.includes(d) ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{n.slice(0, 3)}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">Hours each day
            <select value={s.hours} onChange={(e) => update({ hours: Number(e.target.value) })} className="mt-1 w-full border border-line rounded px-3 py-2.5 text-sm bg-white" data-testid="tt-hours">
              {[1, 2, 3, 4, 5].map((h) => <option key={h} value={h}>{h} hour{h === 1 ? '' : 's'}</option>)}
            </select>
          </label>
          <label className="text-sm">Start at
            <select value={s.start} onChange={(e) => update({ start: Number(e.target.value) })} className="mt-1 w-full border border-line rounded px-3 py-2.5 text-sm bg-white" data-testid="tt-start">
              {Array.from({ length: 17 }, (_, i) => i + 5).map((h) => <option key={h} value={h}>{fmtTime(h * 60)}</option>)}
            </select>
          </label>
        </div>
      </section>

      {courses.length === 0 && <p className="text-sm text-graphite/60">Nothing to schedule: either you have no courses with notes yet, or you have finished every topic.</p>}
      {courses.length > 0 && table.length === 0 && <p className="text-sm text-graphite/60">Pick at least one study day.</p>}

      <div className="space-y-4" data-testid="tt-table">
        {table.map((d) => (
          <section key={d.day} className="bg-white border border-line rounded-2xl p-5" data-testid={`tt-${d.day}`}>
            <h2 className="font-display text-base font-semibold mb-2">{d.name}</h2>
            <ul className="space-y-2">
              {d.blocks.map((b, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="font-mono text-xs text-graphite/55 w-[88px] pt-0.5 flex-shrink-0">{fmtTime(b.start)}–{fmtTime(b.end)}</span>
                  <span><strong>{displayCode(b.code)}</strong>{b.topic ? <span className="text-graphite/65"> · {b.topic}</span> : null}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {table.length > 0 && <button onClick={() => window.print()} className="no-print press mt-6 border border-line bg-white px-5 py-3 rounded font-medium text-sm">Print or save as PDF</button>}
    </div>
  )
}
