import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import JambCountdown from '../components/JambCountdown.jsx'
import CompeteCard from '../components/CompeteCard.jsx'
import { saveTrack } from '../lib/track.js'
import { useReport } from './PostUtmeProgress.jsx'
import { nextFocus } from '../lib/postUtmeProgress.js'

// The JAMB / Post-UTME home. Subjects here are separate from the university course list, so nothing on
// this page touches CGPA, levels or promotion. Each subject opens its own page with lessons and past questions.
export default function Jamb() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const { report } = useReport('jamb')
  const focus = nextFocus(report)
  const hr = new Date().getHours()
  const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'
  const totalQ = JAMB_SUBJECTS.reduce((n, s) => { const c = getCourse(s.code); return n + (c ? c.topics.reduce((m, t) => m + t.questionCount, 0) : 0) }, 0)
  async function goTo(track, to) {
    if (!(await saveTrack(user, track))) return
    await refreshProfile()
    navigate(to)
  }

  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-7 py-6 sm:py-10">
      <div className="mb-4" data-testid="jamb-greeting">
        <div className="text-[15px] text-graphite/60 font-medium">{greeting}{profile?.username ? `, ${profile.username}` : ''} 👋</div>
        <div className="font-display text-[34px] font-extrabold text-cobalt leading-tight">Alma JAMB</div>
      </div>

      <div className="hero-glow text-white rounded-3xl p-6 sm:p-8 mb-5 relative overflow-hidden" data-testid="jamb-hero">
        <div className="text-[13px] font-semibold text-white/75 mb-1 relative">JAMB UTME prep</div>
        <h1 className="font-display text-[28px] sm:text-[36px] font-extrabold leading-[1.1] mb-4 relative">Get ready for exam day</h1>
        <div className="flex flex-wrap gap-2 relative">
          <span className="chip bg-white text-night">{JAMB_SUBJECTS.length} subjects</span>
          <span className="chip bg-white text-night">{totalQ.toLocaleString()} questions</span>
          <span className="chip bg-white text-night">Lessons + timed CBT</span>
        </div>
      </div>

      <JambCountdown />
      <CompeteCard />

      <div className="text-[12px] font-bold uppercase tracking-wider text-graphite/45 mb-3">Jump into</div>
      <Link to="/jamb/mocks" data-testid="jamb-cbt-card" className="press lift block hero-glow rounded-3xl p-5 text-white relative overflow-hidden mb-3">
        <div className="flex items-center gap-4 relative">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-[34px] shrink-0" aria-hidden="true">🧪</div>
          <div className="min-w-0 flex-1"><div className="font-display text-[24px] font-extrabold leading-tight">Mock Exams</div><div className="text-[14px] text-white/80 leading-snug">General UTME mock out of 400, subject mocks and topic mocks</div></div>
          <span className="bg-white text-cobalt font-bold rounded-full px-5 py-2.5 text-sm shrink-0">Start</span>
        </div>
      </Link>
      <div className="grid grid-cols-2 gap-3 mb-3">
        {[
          { to: '/jamb/past', icon: '📄', bg: 'bg-cobalt-pale', title: 'Past Questions', text: 'By subject, then by year (1983 to 2026)', id: 'past' },
          { to: '#subjects', icon: '📚', bg: 'bg-flame-pale', title: 'Study Mode', text: 'Lessons and practice by topic', id: 'study' },
          { to: '/jamb/progress', icon: '🎯', bg: 'bg-rose-pale', title: 'Weak Areas', text: "Fix what's holding you back", id: 'weak' },
          { to: '/jamb/progress', icon: '📈', bg: 'bg-mint-pale', title: 'My Progress', text: 'See your scores improve', id: 'progress' }
        ].map((t) => {
          const body = (<><div className={`w-14 h-14 rounded-2xl ${t.bg} flex items-center justify-center text-[28px] mb-3`} aria-hidden="true">{t.icon}</div><div className="font-display text-[18px] font-extrabold leading-tight">{t.title}</div><div className="text-[13px] text-graphite/60 mt-0.5 leading-snug">{t.text}</div></>)
          const cls = 'press lift block bg-white border-2 border-line hover:border-cobalt/50 rounded-3xl p-4'
          return t.to.startsWith('#')
            ? <a key={t.id} href={t.to} data-testid={`jamb-tile-${t.id}`} className={cls} onClick={(e) => { e.preventDefault(); document.getElementById('subjects')?.scrollIntoView({ behavior: 'smooth' }) }}>{body}</a>
            : <Link key={t.id} to={t.to} data-testid={`jamb-tile-${t.id}`} className={cls}>{body}</Link>
        })}
      </div>
      <Link to="/jamb/progress" data-testid="jamb-progress-card" className="press lift block bg-white border-2 border-cobalt/25 rounded-3xl p-4 mb-3">
        {report.overall.sessions === 0 ? (
          <div className="flex items-center gap-3"><span className="text-[28px]" aria-hidden="true">🌱</span><div><div className="font-display text-[16px] font-bold">Track your progress</div><div className="text-[13px] text-graphite/60">Answer some questions and we will show your weak areas and how much you improve.</div></div></div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display text-[16px] font-bold">{report.weak.length ? `${report.weak.length} weak area${report.weak.length === 1 ? '' : 's'} to fix` : 'No weak areas right now'}</div>
              <div className="text-[13px] text-graphite/60 truncate">{focus ? `Next: ${focus.topic.title}` : 'Keep practising to stay sharp'}{report.overall.change !== null && report.overall.change > 0 ? ` · you are up ${report.overall.change} points` : ''}</div>
            </div>
            <span className="text-cobalt font-bold text-sm shrink-0">See progress</span>
          </div>
        )}
      </Link>
      <Link to="/jamb/mock" data-testid="jamb-mock-card" className="block text-center text-[13px] text-graphite/55 font-medium underline underline-offset-4 mb-8 py-1">Classic UTME mock (4 fixed subjects, 2 hours)</Link>

      <div id="subjects" className="scroll-mt-20" />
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
