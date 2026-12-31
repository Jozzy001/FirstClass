import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { saveTrack } from '../lib/track.js'

// The Post-UTME home. It is not tied to one school: every candidate uses the same subject practice and mocks.
// The journey is JAMB, then Post-UTME, then 100 level, and this page shows where the student is on it.
const STAGES = [
  { id: 'jamb', label: 'JAMB', to: '/jamb' },
  { id: 'postutme', label: 'Post-UTME', to: '/postutme' },
  { id: 'university', label: '100 level', to: null }
]

export default function PostUtme() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  async function goTo(track, to) {
    if (!(await saveTrack(user, track))) return
    await refreshProfile()
    navigate(to)
  }

  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="postutme-page">
      <ol className="flex items-center gap-2 mb-5 text-[12.5px] font-semibold" aria-label="Your journey" data-testid="journey">
        {STAGES.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2 min-w-0">
            {s.to ? (
              <Link to={s.to} className={`rounded-full px-3.5 py-1.5 ${s.id === 'postutme' ? 'bg-night text-zest' : 'bg-white border border-line text-graphite/70'}`}>{s.label}</Link>
            ) : (
              <span className="rounded-full px-3.5 py-1.5 bg-white border border-line text-graphite/70">{s.label}</span>
            )}
            {i < STAGES.length - 1 && <span className="text-graphite/30" aria-hidden="true">›</span>}
          </li>
        ))}
      </ol>

      <div className="hero-glow text-white rounded-3xl p-6 sm:p-9 mb-5 relative overflow-hidden">
        <div className="absolute -right-5 -top-5 text-[110px] leading-none opacity-20 select-none float" aria-hidden="true">🏛️</div>
        <span className="chip bg-zest text-night mb-4">Post-UTME</span>
        <h1 className="font-display text-[30px] sm:text-[40px] font-extrabold leading-[1.05] mb-3 relative">Beat the school screening</h1>
        <p className="text-white/80 max-w-[520px] text-[15px] leading-relaxed relative">
          Every school sets its own Post-UTME, but the questions come from the same subjects you already know. Sharpen them here, then sit the paper with confidence.
        </p>
      </div>

      <Link to="/jamb/mock" data-testid="postutme-mock-card" className="press lift flex items-center gap-4 bg-night text-white rounded-2xl p-5 mb-5 night-glow shadow-pop">
        <div className="w-14 h-14 rounded-2xl bg-zest text-night flex items-center justify-center text-[28px] flex-shrink-0" aria-hidden="true">⏱️</div>
        <div className="flex-1">
          <div className="font-display text-[19px] font-bold">Take a timed mock</div>
          <div className="text-[13px] text-white/75 mt-0.5 leading-snug">Drill one subject or mix four, against the clock, with corrections after you submit.</div>
        </div>
        <div className="text-zest text-2xl font-bold" aria-hidden="true">›</div>
      </Link>

      <div className="rounded-2xl bg-white border border-line p-4 mb-8 text-[13.5px] text-graphite/75 leading-snug" data-testid="postutme-note">
        <b className="text-graphite">Post-UTME past questions are being added.</b> Until they land, the subject banks below are the best practice for any school, because Post-UTME papers draw on the same syllabus.
      </div>

      <h2 className="font-display text-2xl font-extrabold mb-3">Practise by subject</h2>
      <div className="grid grid-cols-2 gap-3" data-testid="postutme-subjects">
        {JAMB_SUBJECTS.map((s) => {
          const c = getCourse(s.code)
          const total = c ? c.topics.reduce((n, t) => n + t.questionCount, 0) : 0
          const look = subjectLook(s.code)
          return (
            <Link key={s.code} to={`/jamb/subject/${s.code}`} data-testid={`pu-subject-${s.code}`} className="press lift group bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-4 block">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-[24px] mb-3 shadow-card group-hover:scale-110 transition-transform" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }} aria-hidden="true">{look.icon}</div>
              <div className="font-display text-[16px] sm:text-[17px] font-bold leading-tight">{s.name}</div>
              <div className="text-[12.5px] text-graphite/55 mt-1 font-medium">{total.toLocaleString()} questions</div>
            </Link>
          )
        })}
      </div>

      <div className="mt-12 rounded-2xl bg-white border border-line p-5 text-center" data-testid="postutme-next-stage">
        <div className="font-display text-[17px] font-bold mb-1">Admitted? Welcome to 100 level.</div>
        <p className="text-sm text-graphite/65 mb-4">Switch to the university track for courses, tests and your CGPA.</p>
        <button onClick={() => goTo('university', profile?.faculty ? '/' : '/pick-level')} data-testid="goto-university" className="press bg-cobalt text-white font-semibold rounded-full px-6 py-2.5 text-sm">Start 100 level</button>
        <div className="mt-4 text-sm text-graphite/55">
          Still waiting on JAMB?{' '}
          <button onClick={() => goTo('jamb', '/jamb')} data-testid="back-to-jamb" className="text-cobalt font-medium underline underline-offset-2">Back to JAMB</button>
        </div>
      </div>
    </div>
  )
}
