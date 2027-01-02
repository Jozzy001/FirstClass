import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { POSTUTME_SUBJECTS, POSTUTME_FACULTIES, subjectLook } from '../data/jambSubjects.js'
import { saveTrack } from '../lib/track.js'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import CompeteCard from '../components/CompeteCard.jsx'
import UniversityField from '../components/UniversityField.jsx'
import { useReport } from './PostUtmeProgress.jsx'
import { nextFocus } from '../lib/postUtmeProgress.js'
import { hasDrill } from '../lib/practiceGen.js'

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
  const [facultyId, setFacultyId] = useState(() => { try { return localStorage.getItem('fc_pu_faculty') || '' } catch { return '' } })
  const faculty = POSTUTME_FACULTIES.find((f) => f.id === facultyId) || null
  function chooseFaculty(id) {
    setFacultyId(id)
    try { id ? localStorage.setItem('fc_pu_faculty', id) : localStorage.removeItem('fc_pu_faculty') } catch { /* storage unavailable */ }
  }
  const { report } = useReport()
  const hr = new Date().getHours()
  const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'
  const totalQ = POSTUTME_SUBJECTS.reduce((n, s) => { const c = getCourse(s.code); return n + (c ? c.topics.reduce((m, t) => m + t.questionCount, 0) : 0) }, 0)
  const focus = nextFocus(report)
  const [editingSchool, setEditingSchool] = useState(false)
  const [school, setSchool] = useState(profile?.university || '')
  const [schoolErr, setSchoolErr] = useState(null)
  async function saveSchool() {
    const v = school.trim().replace(/\s+/g, ' ')
    if (v.length < 3) return setSchoolErr('Type your university.')
    try {
      await setDoc(doc(db, 'users', user.uid), { university: v }, { merge: true })
      await refreshProfile()
      setEditingSchool(false); setSchoolErr(null)
    } catch { setSchoolErr('Could not save. Check your internet and try again.') }
  }
  const subjects = faculty ? faculty.subjects.map((c) => POSTUTME_SUBJECTS.find((s) => s.code === c)).filter(Boolean) : []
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

      <div className="mb-4" data-testid="pu-greeting">
        <div className="text-[15px] text-graphite/60 font-medium">{greeting}{profile?.username ? `, ${profile.username}` : ''} 👋</div>
        <div className="font-display text-[34px] font-extrabold text-cobalt leading-tight">Alma Post-UTME</div>
      </div>

      <div className="hero-glow text-white rounded-3xl p-6 sm:p-8 mb-5 relative overflow-hidden" data-testid="pu-hero">
        <div className="text-[13px] font-semibold text-white/75 mb-1 relative">Post-UTME prep</div>
        <h1 className="font-display text-[28px] sm:text-[36px] font-extrabold leading-[1.1] mb-4 relative">Get ready for screening day</h1>
        <div className="flex flex-wrap gap-2 relative">
          <span className="chip bg-white text-night">{POSTUTME_SUBJECTS.length - 1} subjects</span>
          <span className="chip bg-white text-night">{totalQ.toLocaleString()} questions</span>
          <span className="chip bg-white text-night">Timed CBT</span>
        </div>
      </div>

      <div className="mb-6" data-testid="school-line">
        {profile?.university && !editingSchool ? (
          <div className="flex items-center justify-between gap-3 bg-white border border-line rounded-2xl px-4 py-3">
            <div className="min-w-0"><div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50">Applying to</div><div className="font-semibold text-[15px] truncate" data-testid="school-name">{profile.university}</div></div>
            <button onClick={() => { setSchool(profile.university); setEditingSchool(true) }} className="text-sm font-semibold text-cobalt shrink-0" data-testid="change-school">Change</button>
          </div>
        ) : (
          <div className="bg-white border-2 border-cobalt/30 rounded-2xl p-4" data-testid="school-form">
            <UniversityField value={school} onChange={setSchool} label="Which university are you applying to?" data-testid="school-input" />
            {schoolErr && <p className="text-sm text-rose mt-2" role="alert">{schoolErr}</p>}
            <div className="flex gap-2 mt-3">
              <button onClick={saveSchool} data-testid="school-save" className="press bg-cobalt text-white px-5 py-2 rounded-full text-sm font-bold">Save</button>
              {profile?.university && <button onClick={() => setEditingSchool(false)} className="px-4 py-2 text-sm text-graphite/60 font-medium">Cancel</button>}
            </div>
          </div>
        )}
      </div>

      <CompeteCard />
      <div className="text-[12px] font-bold uppercase tracking-wider text-graphite/45 mb-3">Jump into</div>
      <div className="space-y-3 mb-3">
        <Link to="/postutme/mocks" data-testid="pu-cbt-card" className="press lift block hero-glow rounded-3xl p-5 text-white relative overflow-hidden">
          <div className="flex items-center gap-4 relative">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-[34px] shrink-0" aria-hidden="true">🧪</div>
            <div className="min-w-0 flex-1"><div className="font-display text-[24px] font-extrabold leading-tight">Mock Exams</div><div className="text-[14px] text-white/80 leading-snug">Full timed exam simulation</div></div>
            <span className="bg-white text-cobalt font-bold rounded-full px-5 py-2.5 text-sm shrink-0">Start</span>
          </div>
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        {[
          { to: '#subjects', icon: '📚', bg: 'bg-cobalt-pale', title: 'Study Mode', text: 'Practise by topic', id: 'study' },
          { to: '/postutme/fresh', icon: '✨', bg: 'bg-flame-pale', title: 'Fresh Questions', text: 'New numbers every time', id: 'fresh' },
          { to: '/postutme/progress', icon: '🎯', bg: 'bg-rose-pale', title: 'Weak Areas', text: "Fix what's holding you back", id: 'weak' },
          { to: '/postutme/progress', icon: '📈', bg: 'bg-mint-pale', title: 'My Progress', text: 'See your scores improve', id: 'progress' }
        ].map((t) => {
          const body = (<><div className={`w-14 h-14 rounded-2xl ${t.bg} flex items-center justify-center text-[28px] mb-3`} aria-hidden="true">{t.icon}</div><div className="font-display text-[18px] font-extrabold leading-tight">{t.title}</div><div className="text-[13px] text-graphite/60 mt-0.5 leading-snug">{t.text}</div></>)
          const cls = 'press lift block bg-white border-2 border-line hover:border-cobalt/50 rounded-3xl p-4'
          return t.to.startsWith('#')
            ? <a key={t.id} href={t.to} data-testid={`pu-tile-${t.id}`} className={cls} onClick={(e) => { e.preventDefault(); document.getElementById('subjects')?.scrollIntoView({ behavior: 'smooth' }) }}>{body}</a>
            : <Link key={t.id} to={t.to} data-testid={`pu-tile-${t.id}`} className={cls}>{body}</Link>
        })}
      </div>
      <Link to="/postutme/progress" data-testid="pu-progress-card" className="press lift block bg-white border-2 border-cobalt/25 rounded-3xl p-4 mb-8">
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

      <div id="subjects" className="scroll-mt-20" />
      {!faculty ? (
        <section data-testid="faculty-picker">
          <h2 className="font-display text-2xl font-extrabold mb-1">Which faculty are you applying to?</h2>
          <p className="text-sm text-graphite/65 mb-4">We show the subjects that faculty usually tests. You can change this any time.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {POSTUTME_FACULTIES.map((f) => (
              <button key={f.id} onClick={() => chooseFaculty(f.id)} data-testid={`faculty-${f.id}`} className="press lift text-left bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-5">
                <div className="text-[28px] mb-2" aria-hidden="true">{f.icon}</div>
                <div className="font-display text-[17px] font-bold leading-tight">{f.name}</div>
                <div className="text-[13px] text-graphite/60 mt-1 leading-snug">{f.desc}</div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section data-testid="postutme-subjects-section">
          <div className="flex items-end justify-between gap-3 mb-3">
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50">Your faculty</div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">{faculty.icon} {faculty.name}</h2>
            </div>
            <button onClick={() => chooseFaculty('')} data-testid="change-faculty" className="text-sm font-semibold text-cobalt shrink-0">Change</button>
          </div>
          <p className="text-[13.5px] text-graphite/65 mb-4">Real past questions with the correct answer and an explanation after every one.</p>
          <div className="grid grid-cols-2 gap-3" data-testid="postutme-subjects">
            {subjects.map((s) => {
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
        </section>
      )}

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
