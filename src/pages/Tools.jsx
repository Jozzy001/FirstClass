import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isExam } from '../lib/stage.js'

const GROUPS = [
  {
    title: 'Calculators and reference',
    tools: [
      { to: '/tools/calculator', icon: '🧮', title: 'Scientific calculator', text: 'Trig, logs, powers, roots and factorials. Degrees or radians. Type or tap.', id: 'calculator' },
      { to: '/tools/converter', icon: '⇄', title: 'Unit converter', text: 'Length, mass, pressure, energy, temperature, speed and more.', id: 'converter' },
      { to: '/tools/solver', icon: '𝑥', title: 'Equation solver', text: 'Quadratic equations, and two or three simultaneous equations.', id: 'solver' },
      { to: '/tools/periodic-table', icon: '⚛️', title: 'Periodic table', text: 'All 118 elements with atomic number, mass, group and period.', id: 'periodic' },
      { to: '/tools/constants', icon: '🔬', title: 'Physical constants', text: 'The constants you need in physics and chemistry. Tap to copy.', id: 'constants' },
      { to: '/tools/gpa', icon: '🎯', title: 'GPA and target planner', text: 'Work out your GPA, and what you must score to reach the CGPA you want.', id: 'gpa' }
    ]
  },
  {
    title: 'Study habits',
    tools: [
      { to: '/tools/flashcards', icon: '🗂️', title: 'Flashcards', text: 'Cards made from your lessons. Missed ones come back sooner.', id: 'flashcards' },
      { to: '/challenge', icon: '🤝', title: 'Challenge a friend', text: 'Answer 10 questions, send the link on WhatsApp, and see who scores higher.', id: 'challenge' },
      { to: '/tools/timetable', icon: '🗓️', title: 'Study timetable (optional)', text: 'Want a plan for your week? Pick your days and hours and we fill in study blocks.', id: 'timetable' },
      { to: '/daily', icon: '⚡', title: 'Daily challenge', text: 'Five quick questions a day to keep your streak going.', id: 'daily' }
    ]
  }
]

export default function Tools() {
  const { profile } = useAuth()
  const exam = isExam(profile)
  return (
    <div className="max-w-[860px] mx-auto px-5 sm:px-7 py-8 sm:py-12" data-testid="tools-page">
      <h1 className="font-display text-2xl font-semibold mb-2">Study tools</h1>
      <p className="text-sm text-graphite/65 mb-8">Calculators, references and study helpers, all in one place.</p>
      {GROUPS.map((g) => ({ ...g, tools: g.tools.filter((t) => !(exam && (t.id === 'gpa'))) })).map((g) => (
        <section key={g.title} className="mb-9">
          <h2 className="font-display text-base font-semibold mb-3">{g.title}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.tools.map((t) => (
              <Link key={t.id} to={t.to} className="press flex items-center gap-3.5 bg-white border border-line rounded-2xl p-4 lift shadow-sm" data-testid={`tool-${t.id}`}>
                <div className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-violet-100 to-cobalt/10 grid place-items-center text-2xl" aria-hidden="true">{t.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[16px] font-semibold leading-tight mb-0.5">{t.title}</div>
                  <div className="text-[13px] leading-snug text-graphite/65">{t.text}</div>
                </div>
                <span className="text-graphite/30 text-lg" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
