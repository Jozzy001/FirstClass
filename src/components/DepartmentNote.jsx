import React from 'react'
import { ENGINEERING_YEARS } from '../data/engineeringDepartments.js'

function Block({ title, items }) {
  return (
    <div>
      <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide mb-1.5">{title}</div>
      <ul className="space-y-1 text-[13.5px] text-graphite/80 list-disc pl-4">
        {items.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  )
}

/** A short note on a department: what it is, what it covers, careers, and skills worth building. */
export default function DepartmentNote({ dept }) {
  if (!dept) return null
  return (
    <div className="bg-white border border-cobalt/25 rounded-xl p-5 mt-2" data-testid={`dept-note-${dept.id}`}>
      <p className="text-[14.5px] text-graphite/85 leading-relaxed mb-4">{dept.about}</p>
      <div className="grid sm:grid-cols-3 gap-5">
        <Block title="What you study" items={dept.studies} />
        <Block title="Where it can take you" items={dept.careers} />
        <Block title="Skills to build" items={dept.skills} />
      </div>
      <p className="text-xs text-graphite/50 mt-4">Usually a {ENGINEERING_YEARS}-year programme. This is a general guide. Your department gives you the exact syllabus.</p>
    </div>
  )
}
