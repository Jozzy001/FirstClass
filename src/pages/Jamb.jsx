import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import JambCountdown from '../components/JambCountdown.jsx'
import { saveTrack } from '../lib/track.js'

// The JAMB / Post-UTME home. Subjects here are separate from the university course list, so nothing on
// this page touches CGPA, levels or promotion. Each subject opens its own page with lessons and past questions.
export default function Jamb() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  async function goTo(track, to) {
    if (!(await saveTrack(user, track))) return
    await refreshProfile()
    navigate(to)
  }

  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-7 py-6 sm:py-10">
      <div className="hero-glow text-white rounded-3xl p-6 sm:p-9 mb-5 relative overflow-hidden">
        <div className="absolute -right-6 -top-6 text-[120px] leading-none opacity-20 select-none float" aria-hidden="true">🎯</div>
        <span className="chip bg-zest text-night mb-4">JAMB (UTME)</span>
        <h1 className="font-display text-[32px] sm:text-[42px] font-extrabold leading-[1.05] mb-3 relative">Prepare for the exam that gets you in</h1>
        <p className="text-white/80 max-w-[520px] text-[15px] leading-relaxed relative">
          Real past questions with instant corrections, and lessons that fix the topics you miss. Start with Use of English, the one subject every candidate writes.
        </p>
      </div>

      <JambCountdown />

      <Link to="/jamb/mock" data-testid="jamb-mock-card" className="press lift flex items-center gap-4 bg-night text-white rounded-2xl p-5 mb-8 night-glow shadow-pop">
        <div className="w-14 h-14 rounded-2xl bg-zest text-night flex items-center justify-center text-[28px] flex-shrink-0" aria-hidden="true">⏱️</div>
        <div className="flex-1">
          <div className="font-display text-[19px] font-bold">Take a timed mock exam</div>
          <div className="text-[13px] text-white/75 mt-0.5 leading-snug">The full UTME: English plus three subjects, 180 questions, 2 hours, scored out of 400. Or drill one subject.</div>
        </div>
        <div className="text-zest text-2xl font-bold" aria-hidden="true">›</div>
      </Link>

      <h2 className="font-display text-2xl font-extrabold mb-3">Choose a subject</h2>
      <div className="grid grid-cols-2 gap-3" data-testid="jamb-subjects">
        {JAMB_SUBJECTS.map((s) => {
          const c = getCourse(s.code)
          const total = c ? c.topics.reduce((n, t) => n + t.questionCount, 0) : 0
          const look = subjectLook(s.code)
          const wide = s.code === 'JENG'
          return (
            <Link key={s.code} to={`/jamb/subject/${s.code}`} data-testid={`subject-${s.code}`} className={`press lift group bg-white border-2 rounded-2xl p-4 block ${wide ? 'col-span-2 border-cobalt' : 'border-line hover:border-cobalt/50'}`}>
              <div className={wide ? 'flex items-center gap-4' : ''}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-[24px] mb-3 shadow-card group-hover:scale-110 transition-transform" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})`, marginBottom: wide ? 0 : undefined }} aria-hidden="true">{look.icon}</div>
                <div>
                  <div className="font-display text-[16px] sm:text-[17px] font-bold leading-tight">{s.name}</div>
                  {wide && <span className="chip bg-cobalt-pale text-cobalt-deep mt-1.5">Compulsory for every candidate</span>}
                  <div className="text-[12.5px] text-graphite/55 mt-1 font-medium">{total.toLocaleString()} questions</div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt-12 rounded-2xl bg-white border border-line p-5 text-center" data-testid="jamb-next-stage">
        <div className="font-display text-[17px] font-bold mb-1">Done with JAMB? Next is Post-UTME.</div>
        <p className="text-sm text-graphite/65 mb-4">Your school's own screening exam. Same subjects, sharper practice.</p>
        <Link to="/postutme" className="press inline-block bg-cobalt text-white font-semibold rounded-full px-6 py-2.5 text-sm" data-testid="goto-postutme">Open Post-UTME</Link>
        {profile?.track === 'jamb' && (
          <div className="mt-4 text-sm text-graphite/55">
            Already at university?{' '}
            <button onClick={() => goTo('university', '/')} data-testid="switch-university" className="text-cobalt font-medium underline underline-offset-2">Switch to the university track</button>
          </div>
        )}
      </div>
    </div>
  )
}
