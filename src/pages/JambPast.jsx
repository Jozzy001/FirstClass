import React, { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCourse, loadCourseQuestions } from '../data/courseData.js'
import { JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { useLoaded } from '../lib/useLoaded.js'
import LoadingBlock from '../components/LoadingBlock.jsx'
import { getPastResults } from '../lib/store.js'

/** Official past questions are the ones tagged "JAMB <year>". Classwork and untagged questions are not past papers. */
export function paperYears(course) {
  const by = {}
  for (const t of course.topics) for (const q of t.questions) {
    const y = Number(q.year)
    if (y && /^JAMB/i.test(String(q.source || ''))) by[y] = (by[y] || 0) + 1
  }
  return Object.entries(by).map(([year, count]) => ({ year: Number(year), count })).sort((a, b) => b.year - a.year)
}

// Past questions, step 1: pick a subject (no code). Step 2 (with :code): pick a year.
export default function JambPast() {
  const { code } = useParams()
  if (!code) return <SubjectList />
  return <YearList code={code} />
}

function SubjectList() {
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="past-subjects">
      <Link to="/jamb" className="text-sm text-graphite/60 font-medium">← JAMB</Link>
      <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-tight mt-2 mb-1">Past questions</h1>
      <p className="text-[14px] text-graphite/65 mb-5">Pick a subject, then a year. Sit a whole JAMB paper exactly as it was set.</p>
      <div className="space-y-3">
        {JAMB_SUBJECTS.map((s) => {
          const look = subjectLook(s.code)
          return (
            <Link key={s.code} to={`/jamb/past/${s.code}`} data-testid={`past-subject-${s.code}`} className="press lift flex items-center gap-4 bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-4">
              <span className="w-12 h-12 rounded-xl flex items-center justify-center text-[24px] shrink-0" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }} aria-hidden="true">{look.icon}</span>
              <span className="flex-1 font-display font-bold text-[17px]">{s.name}</span>
              <span className="text-cobalt font-bold" aria-hidden="true">›</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function YearList({ code }) {
  const meta = getCourse(code)
  const loaded = useLoaded(meta ? () => loadCourseQuestions(code) : null, `past-${code}`)
  const years = useMemo(() => (loaded.data ? paperYears(loaded.data) : []), [loaded.data])
  const results = getPastResults().filter((r) => r.code === code)
  if (!meta) return <div className="max-w-[560px] mx-auto px-6 py-16 text-center"><Link to="/jamb/past" className="text-cobalt font-medium">← Past questions</Link></div>
  if (!loaded.data) return <LoadingBlock state={loaded} label="Loading past papers" />
  const subject = JAMB_SUBJECTS.find((s) => s.code === code)
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="past-years">
      <Link to="/jamb/past" className="text-sm text-graphite/60 font-medium">← Past questions</Link>
      <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-tight mt-2 mb-1">{subject?.name}</h1>
      <p className="text-[14px] text-graphite/65 mb-5">{years.length} year{years.length === 1 ? '' : 's'} of real JAMB questions. Your best score shows on each year you have tried.</p>
      {years.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-line rounded-2xl p-6 text-center text-graphite/65">No year-tagged past papers for this subject yet.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {years.map((y) => {
            const mine = results.filter((r) => r.year === y.year)
            const best = mine.length ? Math.max(...mine.map((r) => r.pct)) : null
            return (
              <Link key={y.year} to={`/jamb/past/${code}/${y.year}`} data-testid={`year-${y.year}`} className="press lift bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-4">
                <div className="font-display text-[26px] font-extrabold leading-none">{y.year}</div>
                <div className="text-[12.5px] text-graphite/55 mt-1">{y.count} questions</div>
                <div className={`text-[12.5px] font-bold mt-2 ${best === null ? 'text-cobalt' : best >= 70 ? 'text-mint' : best >= 50 ? 'text-cobalt-deep' : 'text-flame'}`}>{best === null ? 'Not tried' : `Best ${best}%`}</div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
