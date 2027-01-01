import React from 'react'
import { Link } from 'react-router-dom'
import { getCourse } from '../data/courseData.js'
import { POSTUTME_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { drillTopics, templateCount } from '../lib/practiceGen.js'
import { useReport } from './PostUtmeProgress.jsx'

// Every topic that has freshly generated questions, grouped by subject, with the student's recent score on each.
export default function PostUtmeFresh() {
  const { report } = useReport()
  const byKey = Object.fromEntries(report.topics.map((t) => [`${t.code}::${t.topicId}`, t]))
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="pu-fresh">
      <Link to="/postutme" className="text-sm text-graphite/60 font-medium">← Post-UTME</Link>
      <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-tight mt-2 mb-1">Fresh questions</h1>
      <p className="text-[14px] text-graphite/65 mb-5">New numbers every time, in the style of the real papers. Each answer comes with the working, so you learn the method and not just the answer.</p>
      {['PMTH', 'PPHY', 'PCHM'].map((code) => {
        const c = getCourse(code); const look = subjectLook(code); const sub = POSTUTME_SUBJECTS.find((s) => s.code === code)
        if (!c) return null
        const ids = drillTopics(code)
        return (
          <section key={code} className="mb-7">
            <h2 className="font-display text-xl font-extrabold mb-2">{look.icon} {sub?.name}</h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {ids.map((id) => {
                const t = c.topics.find((x) => x.id === id); if (!t) return null
                const r = byKey[`${code}::${id}`]
                return (
                  <Link key={id} to={`/postutme/drill/${code}/${id}`} data-testid={`fresh-${id}`} className="press lift bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
                    <span className="min-w-0"><span className="block font-bold text-[15px] leading-tight">{t.title}</span><span className="block text-[12px] text-graphite/50 mt-0.5">{templateCount(code, id)} kinds of question</span></span>
                    {r && r.recent !== null ? <span className={`font-extrabold shrink-0 ${r.status === 'weak' ? 'text-flame' : r.status === 'strong' ? 'text-mint' : 'text-cobalt-deep'}`}>{r.recent}%</span> : <span className="text-[12px] font-bold text-cobalt shrink-0">New</span>}
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
