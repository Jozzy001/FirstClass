import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCourse } from '../data/courseData.js'
import { JAMB_SUBJECTS, POSTUTME_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { getCbtHistory } from '../lib/store.js'

// Three kinds of mock exam, for JAMB and Post-UTME:
//   General  = the full paper (JAMB: Use of English + 3 subjects, 2 hours, out of 400)
//   Subject  = one subject, timed
//   Topic    = only the topics you choose, timed
const TOPIC_COUNTS = [10, 20, 30, 40, 60]
const totalOf = (code) => { const c = getCourse(code); return c ? c.topics.reduce((n, t) => n + t.questionCount, 0) : 0 }

export default function MockHub({ track = 'jamb' }) {
  const navigate = useNavigate()
  const home = `/${track}`
  const subjects = (track === 'jamb' ? JAMB_SUBJECTS : POSTUTME_SUBJECTS).filter((s) => totalOf(s.code) >= 5)
  const [view, setView] = useState('home') // home | subject | topicSubject | topicPick
  const [code, setCode] = useState(null)
  const [picked, setPicked] = useState([])
  const [count, setCount] = useState(20)
  const last = useMemo(() => getCbtHistory(track)[0] || null, [track])
  const course = code ? getCourse(code) : null
  const topics = course ? course.topics.filter((t) => t.questionCount >= 3) : []
  const available = topics.filter((t) => picked.includes(t.id)).reduce((n, t) => n + t.questionCount, 0)
  const nameOf = (c) => subjects.find((s) => s.code === c)?.name || c
  const back = () => { if (view === 'topicPick') { setView('topicSubject'); setPicked([]) } else setView('home') }
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const startTopic = () => navigate(`${home}/cbt?mode=topic&s=${code}&t=${picked.join(',')}&n=${Math.min(count, Math.max(5, available))}`)

  const Card = ({ icon, title, text, badge, onClick, to, id, dark }) => {
    const cls = `press lift block w-full text-left rounded-3xl p-5 relative overflow-hidden ${dark ? 'hero-glow text-white' : 'bg-white border-2 border-line hover:border-cobalt/50'}`
    const body = (
      <div className="flex items-center gap-4 relative">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-[34px] shrink-0 bounce-on-hover ${dark ? 'bg-white/20' : 'bg-cobalt-pale'}`} aria-hidden="true">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[21px] font-extrabold leading-tight">{title}{badge && <span className={`chip ml-2 align-middle ${dark ? 'bg-zest text-night' : 'bg-cobalt text-white'}`}>{badge}</span>}</div>
          <div className={`text-[14px] leading-snug mt-0.5 ${dark ? 'text-white/80' : 'text-graphite/60'}`}>{text}</div>
        </div>
        <span className={`shrink-0 font-bold rounded-full px-4 py-2 text-sm ${dark ? 'bg-white text-cobalt' : 'bg-cobalt text-white'}`}>Start</span>
      </div>
    )
    return to ? <Link to={to} data-testid={id} className={cls}>{body}</Link> : <button type="button" onClick={onClick} data-testid={id} className={cls}>{body}</button>
  }

  return (
    <div className="max-w-[640px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="mock-hub">
      <div className="flex items-center gap-3 mb-4">
        {view === 'home' ? <Link to={home} className="text-sm text-graphite/60 font-medium">← Back</Link> : <button onClick={back} className="text-sm text-graphite/60 font-medium">← Back</button>}
        <div className="font-display font-bold mx-auto pr-10">Mock Exams</div>
      </div>

      {view === 'home' && (
        <>
          <h1 className="font-display text-[30px] font-extrabold leading-tight mb-1">Choose your mock</h1>
          <p className="text-[14.5px] text-graphite/65 mb-5">Mocks are the fastest way to climb the leaderboard. Every correct answer earns XP.</p>
          <div className="space-y-3">
            <Card dark id="mock-general" icon="🧪" badge={track === 'jamb' ? 'Standard: 400' : null} title="General mock" text={track === 'jamb' ? 'Standard UTME is English plus three subjects, 180 questions, 2 hours. You choose the subjects, the number of questions and the time.' : 'Choose your subjects, how many questions and how much time. The standard is about 40 to 50 per subject.'} to={`${home}/cbt?mode=general`} />
            <Card id="mock-subject" icon="📘" title="Subject mock" text="One subject. You set the number of questions and the time." onClick={() => setView('subject')} />
            <Card id="mock-topic" icon="🎯" title="Topic mock" text="Pick the topics you want to master, then set the questions and time." onClick={() => setView('topicSubject')} />
          </div>
          {last && <div className="mt-6 bg-white border-2 border-line rounded-2xl px-4 py-3 text-sm flex items-center justify-between" data-testid="mock-last"><span className="text-graphite/65">Your last paper: <strong className="text-graphite">{last.pct}%</strong> on {new Date(last.at).toLocaleDateString()}</span><span className="text-cobalt font-bold">Beat it!</span></div>}
        </>
      )}

      {(view === 'subject' || view === 'topicSubject') && (
        <>
          <h1 className="font-display text-[26px] font-extrabold leading-tight mb-1">{view === 'subject' ? 'Pick a subject' : 'Pick a subject first'}</h1>
          <p className="text-[14px] text-graphite/60 mb-4">{view === 'subject' ? 'You get a timed paper of mixed questions from the whole subject.' : 'Next you choose the topics.'}</p>
          <div className="grid grid-cols-2 gap-3" data-testid="mock-subjects">
            {subjects.map((s) => {
              const look = subjectLook(s.code)
              return (
                <button key={s.code} type="button" data-testid={`mock-sub-${s.code}`} onClick={() => { if (view === 'subject') navigate(`${home}/cbt?mode=subject&s=${s.code}`); else { setCode(s.code); setPicked([]); setView('topicPick') } }} className="press lift group bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-4 text-left">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-[24px] mb-3 shadow-card group-hover:scale-110 transition-transform" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }} aria-hidden="true">{look.icon}</div>
                  <div className="font-display text-[16px] font-bold leading-tight">{s.name}</div>
                  <div className="text-[12.5px] text-graphite/55 mt-1 font-medium">{totalOf(s.code).toLocaleString()} questions</div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {view === 'topicPick' && course && (
        <div className="pb-36">
          <h1 className="font-display text-[26px] font-extrabold leading-tight mb-1">{nameOf(code)}: choose topics</h1>
          <p className="text-[14px] text-graphite/60 mb-3">Tick one or more topics.</p>
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => setPicked(topics.map((t) => t.id))} className="press text-[13px] font-bold text-cobalt border-2 border-cobalt/25 rounded-full px-3.5 py-1.5" data-testid="topics-all">Select all</button>
            <button type="button" onClick={() => setPicked([])} className="press text-[13px] font-bold text-graphite/60 border-2 border-line rounded-full px-3.5 py-1.5">Clear</button>
          </div>
          <div className="space-y-2" data-testid="topic-list">
            {topics.map((t) => {
              const on = picked.includes(t.id)
              return (
                <button key={t.id} type="button" onClick={() => toggle(t.id)} aria-pressed={on} data-testid={`topic-${t.id}`} className={`press w-full flex items-center gap-3 text-left border-2 rounded-2xl px-4 py-3 transition-colors ${on ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white'}`}>
                  <span className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-sm font-bold shrink-0 ${on ? 'bg-cobalt border-cobalt text-white' : 'border-line'}`} aria-hidden="true">{on ? '✓' : ''}</span>
                  <span className="min-w-0 flex-1 font-semibold text-[14.5px] leading-snug">{t.title}</span>
                  <span className="text-[12px] text-graphite/50 shrink-0">{t.questionCount} Q</span>
                </button>
              )
            })}
          </div>
          <div className="fixed bottom-0 inset-x-0 z-10 bg-white/95 backdrop-blur border-t border-line px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <div className="max-w-[640px] mx-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-graphite/60">Questions</span>
                <div className="flex gap-1.5" role="radiogroup" aria-label="Number of questions">
                  {TOPIC_COUNTS.map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={count === n} onClick={() => setCount(n)} className={`press rounded-full px-3.5 py-1.5 text-[13px] font-bold border-2 ${count === n ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line'}`}>{n}</button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={startTopic} disabled={picked.length === 0 || available < 5} data-testid="topic-start" className="press w-full bg-cobalt text-white font-extrabold py-3.5 rounded-2xl disabled:opacity-40">
                {picked.length === 0 ? 'Pick at least one topic' : available < 5 ? 'Pick more topics (need 5+ questions)' : `Start topic mock (${Math.min(count, available)} questions)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
