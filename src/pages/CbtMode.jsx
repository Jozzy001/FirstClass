import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCourse, loadCourseQuestions } from '../data/courseData.js'
import { POSTUTME_SUBJECTS, POSTUTME_FACULTIES, JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { buildMock, buildGenericMock, scoreUtme, bandFor, mockMinutes } from '../lib/jambMock.js'
import { saveDraft, loadDraft, clearDraft, recordTopicPractice, recordCbt, getCbtHistory } from '../lib/store.js'
import { useCountUp } from '../lib/useMotion.js'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'
import MiniCalc from '../components/MiniCalc.jsx'
import { TopicActions } from './PostUtmeProgress.jsx'

// CBT mode for JAMB and Post-UTME: choose subjects, choose how many questions each, choose the time, sit the paper, see what to fix.
export const CBT_MIN = 5
const TIMES = [[30, '30 mins'], [60, '1 hour'], [90, '1.5 hrs'], [120, '2 hours']]
function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60)
  return `${h ? h + ':' : ''}${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
function availableFor(code, ids) { const c = getCourse(code); return c ? c.topics.filter((t) => !ids || ids.includes(t.id)).reduce((n, t) => n + t.questionCount, 0) : 0 }
const SUBJECT_TIMES = [[20, '20 mins'], [30, '30 mins'], [45, '45 mins'], [60, '1 hour']]
const TOPIC_TIMES = [[10, '10 mins'], [15, '15 mins'], [20, '20 mins'], [30, '30 mins']]

// Everything that differs between the two exams lives here.
const CONFIG = {
  postutme: {
    draft: 'PU-CBT', subjects: POSTUTME_SUBJECTS, compulsory: [], standard: [], home: '/postutme', progress: '/postutme/progress', max: () => 100,
    defaultCount: (code) => (code === 'PENG' ? 50 : 40),
    start() {
      let id = ''
      try { id = localStorage.getItem('fc_pu_faculty') || '' } catch { /* storage unavailable */ }
      const f = POSTUTME_FACULTIES.find((x) => x.id === id)
      return f ? f.subjects.filter((c) => c !== 'PCUR').slice(0, 4) : ['PENG']
    },
    tip: 'Standard: English plus the subjects your school tests, about 40 to 50 questions each. It is only a guide. You choose the subjects, how many questions and how much time.',
    title: 'CBT paper'
  },
  jamb: {
    draft: 'JAMB-CBT', subjects: JAMB_SUBJECTS, compulsory: [], standard: ['JENG'], home: '/jamb', progress: '/jamb/progress', max: () => 100,
    defaultCount: (code) => (code === 'JENG' ? 60 : 40),
    start: () => ['JENG'],
    tip: 'Standard UTME: Use of English (60 questions) plus three subjects (40 each), 180 questions in 2 hours, scored out of 400. It is only a guide. You choose the subjects, how many questions and how much time.',
    title: 'UTME CBT paper'
  }
}

export default function CbtMode({ track = 'postutme' }) {
  const cfg = CONFIG[track]
  const DRAFT = cfg.draft
  // Mock types: ?mode=general (full paper), ?mode=subject&s=CODE (one subject), ?mode=topic&s=CODE&t=id,id&n=20 (chosen topics)
  const [params] = useSearchParams()
  const codeOk = (c) => cfg.subjects.some((x) => x.code === c)
  const mode = ['general', 'subject', 'topic'].includes(params.get('mode')) && (params.get('mode') === 'general' || codeOk(params.get('s'))) ? params.get('mode') : 'free'
  const topicIds = mode === 'topic' ? (params.get('t') || '').split(',').filter(Boolean) : null
  const nameOf = (code) => cfg.subjects.find((s) => s.code === code)?.name || code
  const capFor = (code) => Math.min(cfg.max(code), availableFor(code, topicIds))
  const [step, setStep] = useState(mode === 'subject' || mode === 'topic' ? 'setup' : 'pick') // pick | setup | running | done
  const [selected, setSelected] = useState(() => (mode === 'subject' || mode === 'topic' ? [params.get('s')] : cfg.start()))
  const [counts, setCounts] = useState(() => (mode === 'topic' ? { [params.get('s')]: Number(params.get('n')) || 20 } : {}))
  const [sheet, setSheet] = useState(false)
  const [minutes, setMinutes] = useState(() => (mode === 'general' && track === 'jamb' ? 120 : mode === 'topic' ? 20 : mode === 'subject' ? 45 : 60))
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState([])
  const [flags, setFlags] = useState([])
  const [current, setCurrent] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [limitMs, setLimitMs] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [confirming, setConfirming] = useState(false)
  const [calc, setCalc] = useState(false)
  const [result, setResult] = useState(null)
  const [resumable, setResumable] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [history, setHistory] = useState(() => getCbtHistory(track))
  const submittedRef = useRef(false)

  const countOf = (code) => Math.max(CBT_MIN, Math.min(capFor(code), counts[code] ?? cfg.defaultCount(code)))
  const total = selected.reduce((n, c) => n + countOf(c), 0)
  const shownPct = useCountUp(step === 'done' && result ? result.pct : 0, { duration: 1000 })

  useEffect(() => {
    const d = loadDraft(DRAFT)
    if (d && Array.isArray(d.ids) && d.limitMs && Date.now() - d.startedAt < d.limitMs) setResumable(d)
    else if (d) clearDraft(DRAFT)
  }, [])
  useEffect(() => {
    if (step !== 'running') return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [step])
  const remaining = step === 'running' ? limitMs - (now - startedAt) : limitMs
  useEffect(() => { if (step === 'running' && remaining <= 0) submit() /* eslint-disable-line react-hooks/exhaustive-deps */ }, [step, remaining])
  useEffect(() => {
    if (step !== 'running') return
    saveDraft(DRAFT, { ids: questions.map((q) => q.id), subjects: questions.map((q) => q.subject), answers, flags, current, startedAt, limitMs })
  }, [step, questions, answers, flags, current, startedAt, limitMs])

  function begin(qs, ans, fl, cur, started, limit) {
    submittedRef.current = false
    setQuestions(qs); setAnswers(ans); setFlags(fl); setCurrent(cur); setStartedAt(started); setLimitMs(limit); setNow(Date.now())
    setConfirming(false); setResult(null); setStep('running')
  }

  async function start() {
    setBusy(true); setError(null)
    try {
      const loaded = await Promise.all(selected.map((c) => loadCourseQuestions(c)))
      const qs = selected.flatMap((c, i) => (mode === 'topic'
        ? buildGenericMock({ ...loaded[i], topics: loaded[i].topics.filter((t) => topicIds.includes(t.id)) }, countOf(c)).map((q) => ({ ...q, subject: c }))
        : buildMock(c, loaded[i], countOf(c))))
      begin(qs, new Array(qs.length).fill(null), new Array(qs.length).fill(false), 0, Date.now(), minutes * 60000)
    } catch { setError('We could not load the questions. Check your internet connection and try again.') } finally { setBusy(false) }
  }

  async function resume() {
    setBusy(true); setError(null)
    try {
      const d = resumable; const codes = [...new Set(d.subjects)]
      const loaded = await Promise.all(codes.map((c) => loadCourseQuestions(c)))
      const index = {}
      loaded.forEach((course, i) => course.topics.forEach((t) => t.questions.forEach((q) => { index[`${codes[i]}:${q.id}`] = { ...q, topicId: t.id, topicTitle: t.title, subject: codes[i] } })))
      const qs = d.ids.map((id, i) => index[`${d.subjects[i]}:${id}`])
      if (qs.some((q) => !q)) { clearDraft(DRAFT); setResumable(null); setError('That paper is out of date, so it was cleared. Start a new one.'); return }
      setResumable(null)
      begin(qs.map((q) => ({ ...q, section: '' })), d.answers, d.flags || new Array(qs.length).fill(false), Math.min(d.current || 0, qs.length - 1), d.startedAt, d.limitMs)
    } catch { setError('We could not load the paper. Check your internet connection and try again.') } finally { setBusy(false) }
  }

  function submit() {
    if (submittedRef.current) return
    submittedRef.current = true
    const scored = scoreUtme(questions, answers)
    const correct = scored.perSubject.reduce((n, s) => n + s.correct, 0)
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0
    for (const s of scored.perSubject) for (const t of s.topicResults) recordTopicPractice({ courseCode: s.code, topicId: t.topicId, topicTitle: t.topicTitle, correct: t.correct, total: t.total, source: 'cbt' })
    const durationSec = Math.min(Math.round(limitMs / 1000), Math.round((Date.now() - startedAt) / 1000))
    setHistory(recordCbt(track, { pct, correct, total: questions.length, durationSec, bySubject: scored.perSubject.map((s) => ({ code: s.code, score: s.score, total: s.total })) }))
    clearDraft(DRAFT)
    setResult({ ...scored, pct, correct })
    setStep('done')
  }

  const toggle = (code) => cfg.compulsory.includes(code) ? null : setSelected((p) => (p.includes(code) ? p.filter((c) => c !== code) : [...p, code]))
  const setCount = (code, v) => setCounts((c) => ({ ...c, [code]: Math.max(CBT_MIN, Math.min(capFor(code), Math.round(Number(v) || CBT_MIN))) }))
  const setMins = (v) => setMinutes(Math.max(5, Math.min(240, Math.round(Number(v) || 5))))
  const bump = (code, d) => setCounts((c) => ({ ...c, [code]: Math.max(CBT_MIN, Math.min(capFor(code), countOf(code) + d)) }))

  // ---------- pick subjects ----------
  if (step === 'pick') {
    return (
      <div className="max-w-[640px] mx-auto px-5 sm:px-7 pt-6 pb-40" data-testid="cbt-pick">
        <div className="flex items-center gap-3 mb-4"><Link to={cfg.home} className="text-sm text-graphite/60 font-medium">← Back</Link><div className="font-display font-bold mx-auto pr-10">CBT Mode</div></div>
        <h1 className="font-display text-[28px] font-extrabold mb-3">Pick your subjects</h1>
        <div className="bg-white border-2 border-line rounded-2xl px-4 py-3 text-[14px] mb-4" data-testid="cbt-tip"><strong>{mode === 'general' ? 'General mock.' : 'Computer-based test.'}</strong> {mode === 'general' ? (track === 'jamb' ? 'Standard UTME: Use of English (60) plus three subjects (40 each), 180 questions, 2 hours, out of 400. That is just a guide: pick any subjects, set your own number of questions and your own time.' : cfg.tip) : cfg.tip}</div>
        {resumable && (
          <div className="bg-flame-pale border border-flame/30 rounded-2xl p-4 mb-4 flex flex-wrap items-center justify-between gap-3" data-testid="cbt-resume">
            <div className="text-sm"><strong>You have an unfinished paper.</strong> {clock(resumable.limitMs - (Date.now() - resumable.startedAt))} left.</div>
            <div className="flex gap-2"><button onClick={resume} disabled={busy} className="bg-flame text-white px-4 py-2 rounded-full text-sm font-bold">Resume</button><button onClick={() => { clearDraft(DRAFT); setResumable(null) }} className="border border-line bg-white px-4 py-2 rounded-full text-sm font-bold">Discard</button></div>
          </div>
        )}
        {error && <p className="text-sm text-rose mb-3" role="alert">{error}</p>}
        <div className="space-y-3">
          {cfg.subjects.filter((s) => capFor(s.code) >= CBT_MIN).map((s) => {
            const on = selected.includes(s.code); const look = subjectLook(s.code); const c = getCourse(s.code)
            return (
              <button key={s.code} onClick={() => toggle(s.code)} aria-pressed={on} data-testid={`cbt-subject-${s.code}`} className={`press w-full flex items-center gap-4 text-left border-2 rounded-2xl p-4 transition-colors ${on ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white'}`}>
                <span className="w-12 h-12 rounded-xl flex items-center justify-center text-[24px] shrink-0" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }} aria-hidden="true">{look.icon}</span>
                <span className="min-w-0 flex-1"><span className="block font-display font-bold text-[17px]">{s.name}{cfg.standard.includes(s.code) && <span className="chip bg-cobalt-pale text-cobalt-deep ml-2 align-middle">In the standard paper</span>}</span><span className="block text-[13px] text-graphite/60 truncate">{c ? c.topics.slice(0, 3).map((t) => t.title).join(', ') : ''}</span></span>
                <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-sm font-bold shrink-0 ${on ? 'bg-cobalt border-cobalt text-white' : 'border-line'}`} aria-hidden="true">{on ? '✓' : ''}</span>
              </button>
            )
          })}
        </div>
        <div className="fixed bottom-0 inset-x-0 z-10 bg-white/95 backdrop-blur border-t border-line px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="max-w-[640px] mx-auto">
            <button onClick={() => setSheet(true)} disabled={!selected.length} data-testid="cbt-customise" className="press w-full border-2 border-cobalt/30 text-cobalt-deep bg-cobalt-pale font-bold py-3 rounded-2xl mb-2 disabled:opacity-40">Customise questions · {total} total</button>
            <button onClick={() => { setMinutes((m) => (m === 60 ? Math.min(120, Math.max(30, Math.ceil(mockMinutes(total) / 30) * 30)) : m)); setStep('setup') }} disabled={!selected.length} data-testid="cbt-continue" className="press w-full bg-cobalt text-white font-extrabold py-3.5 rounded-2xl disabled:opacity-40">{selected.length ? `Continue with ${selected.length} subject${selected.length === 1 ? '' : 's'}` : 'Pick at least one subject'}</button>
          </div>
        </div>
        {sheet && (
          <div className="fixed inset-0 z-20 bg-graphite/50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Customise questions" data-testid="cbt-sheet">
            <div className="bg-white rounded-t-3xl p-6 w-full max-w-[640px] pb-[max(24px,env(safe-area-inset-bottom))]">
              <div className="flex justify-between items-center mb-1"><h2 className="font-display text-xl font-extrabold">Customise questions</h2><button onClick={() => setSheet(false)} aria-label="Close" className="w-9 h-9 rounded-full bg-paper-2 font-bold">✕</button></div>
              <p className="text-sm text-graphite/60 mb-4">Set how many questions you want per subject. Minimum {CBT_MIN}.</p>
              <div className="divide-y divide-line">
                {selected.map((c) => (
                  <div key={c} className="flex items-center justify-between py-3" data-testid={`cbt-count-${c}`}>
                    <div><div className="font-bold">{nameOf(c)}</div><div className="text-[12px] text-graphite/50">{availableFor(c)} available</div></div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => bump(c, -5)} aria-label={`Fewer ${nameOf(c)} questions`} className="w-10 h-10 rounded-full border-2 border-cobalt text-cobalt font-bold text-lg">−</button>
                      <span className="w-8 text-center font-display font-extrabold text-lg num" data-testid={`cbt-n-${c}`}>{countOf(c)}</span>
                      <button onClick={() => bump(c, 5)} aria-label={`More ${nameOf(c)} questions`} className="w-10 h-10 rounded-full bg-cobalt text-white font-bold text-lg">+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center font-bold text-cobalt my-3">Total: {total} questions</div>
              <button onClick={() => setSheet(false)} className="press w-full bg-cobalt text-white font-extrabold py-3.5 rounded-2xl">✓ Done</button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ---------- setup ----------
  if (step === 'setup') {
    return (
      <div className="max-w-[560px] mx-auto px-5 sm:px-7 py-6" data-testid="cbt-setup">
        <div className="flex items-center gap-3 mb-4">{mode === 'subject' || mode === 'topic' ? <Link to={cfg.home + '/mocks'} className="text-sm text-graphite/60 font-medium">← Back</Link> : <button onClick={() => setStep('pick')} className="text-sm text-graphite/60 font-medium">← Back</button>}<div className="font-display font-bold mx-auto pr-10">{mode === 'topic' ? 'Topic mock' : mode === 'subject' ? 'Subject mock' : mode === 'general' ? 'General mock' : 'CBT Setup'}</div></div>
        <div className="hero-glow text-white rounded-3xl p-7 text-center mb-5">
          <div className="text-[44px] leading-none mb-2" aria-hidden="true">🧪</div>
          <div className="font-display text-[40px] font-extrabold leading-none" data-testid="cbt-total">{total} Questions</div>
          <div className="font-display text-lg text-zest mt-2 num">{clock(minutes * 60000)}</div>
        </div>
        <div className="space-y-2 mb-5">
          {selected.map((c) => (
            <div key={c} className="bg-white border-2 border-line rounded-2xl px-4 py-3 flex items-center justify-between gap-3" data-testid={`cbt-row-${c}`}>
              <div className="min-w-0"><div className="font-semibold leading-tight">{nameOf(c)}</div><div className="text-[12px] text-graphite/50">{availableFor(c, topicIds)} available</div></div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => bump(c, -5)} aria-label={`Fewer ${nameOf(c)} questions`} className="press w-9 h-9 rounded-full border-2 border-cobalt text-cobalt font-bold">−</button>
                <input type="number" inputMode="numeric" min={CBT_MIN} max={capFor(c)} value={countOf(c)} onChange={(e) => setCount(c, e.target.value)} aria-label={`${nameOf(c)} questions`} data-testid={`cbt-input-${c}`} className="w-14 text-center font-display font-extrabold text-lg border-2 border-line rounded-xl py-1 num" />
                <button type="button" onClick={() => bump(c, 5)} aria-label={`More ${nameOf(c)} questions`} className="press w-9 h-9 rounded-full bg-cobalt text-white font-bold">+</button>
              </div>
            </div>
          ))}
        </div>
        <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50 mb-2">Time limit</div>
        <div className="grid grid-cols-4 gap-2 mb-5" role="radiogroup" aria-label="Time limit">
          {(mode === 'topic' ? TOPIC_TIMES : mode === 'subject' ? SUBJECT_TIMES : TIMES).map(([m, label]) => (
            <button key={m} role="radio" aria-checked={minutes === m} onClick={() => setMinutes(m)} data-testid={`cbt-time-${m}`} className={`press rounded-2xl py-3 text-[14px] font-semibold border-2 ${minutes === m ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white'}`}>{label}</button>
          ))}
        </div>
        <div className="flex items-center justify-between bg-white border-2 border-line rounded-2xl px-4 py-3 mb-2" data-testid="cbt-custom-time">
          <span className="font-semibold text-[14px]">Or set your own time</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMins(minutes - 5)} aria-label="Less time" className="press w-9 h-9 rounded-full border-2 border-cobalt text-cobalt font-bold">−</button>
            <input type="number" inputMode="numeric" min={5} max={240} value={minutes} onChange={(e) => setMins(e.target.value)} aria-label="Minutes" data-testid="cbt-minutes" className="w-16 text-center font-display font-extrabold text-lg border-2 border-line rounded-xl py-1 num" />
            <span className="text-[13px] text-graphite/55">min</span>
            <button type="button" onClick={() => setMins(minutes + 5)} aria-label="More time" className="press w-9 h-9 rounded-full bg-cobalt text-white font-bold">+</button>
          </div>
        </div>
        <p className="text-[13px] text-graphite/60 mb-5" data-testid="cbt-standard">
          {track === 'jamb' ? 'Standard UTME: 180 questions in 120 minutes.' : 'Standard: about 40 to 50 questions per subject.'} At the real exam pace, {total} questions take about {mockMinutes(total)} minutes. You decide.
        </p>
        <ul className="bg-white border-2 border-line rounded-2xl p-4 text-[14px] space-y-1.5 mb-5 text-graphite/75">
          <li>✅ Questions grouped by subject</li><li>✅ Move freely between questions and flag any to revisit</li><li>✅ Green = answered, Red = unanswered</li><li>🧮 Calculator available during the exam</li><li>🎯 Afterwards: your weak topics, with a lesson and new questions for each</li>
        </ul>
        {error && <p className="text-sm text-rose mb-3" role="alert">{error}</p>}
        <button onClick={start} disabled={busy} data-testid="cbt-start" className="press w-full bg-cobalt text-white font-extrabold py-4 rounded-2xl text-[16px] disabled:opacity-50">{busy ? 'Preparing your paper…' : 'Start Exam ▶'}</button>
        {history.length > 0 && (
          <div className="mt-8" data-testid="cbt-history">
            <h2 className="font-display text-lg font-extrabold mb-2">Your recent papers</h2>
            <div className="space-y-2">{history.slice(0, 5).map((h, i) => (
              <div key={h.at + '-' + i} className="bg-white border border-line rounded-xl px-4 py-3 flex justify-between text-sm"><span className="text-graphite/60">{new Date(h.at).toLocaleDateString()} · {h.bySubject.map((s) => nameOf(s.code)).join(', ')}</span><span className="font-extrabold">{h.pct}%</span></div>
            ))}</div>
          </div>
        )}
      </div>
    )
  }

  // ---------- result ----------
  if (step === 'done' && result) {
    const band = bandFor(result.pct)
    const weak = result.perSubject.flatMap((s) => s.weak).sort((a, b) => b.missed - a.missed).slice(0, 6)
    const wrong = result.perSubject.flatMap((s) => s.wrong.map((w) => ({ ...w, subject: s.code })))
    const prev = history[1] || null
    const unanswered = wrong.filter((w) => w.chosen === null).length
    return (
      <div className="max-w-[760px] mx-auto px-5 sm:px-7 py-10" data-testid="cbt-result">
        <div className="text-center mb-8">
          <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50 mb-2">{cfg.title} complete</div>
          <div className="font-display text-7xl font-extrabold leading-none num" data-testid="cbt-score">{shownPct}%</div>
          <div className="font-display text-xl font-bold mt-3 text-cobalt">{band.label}</div>
          {track === 'jamb' && result.total400 !== null && <div className="font-display text-lg font-bold mt-2" data-testid="cbt-utme">UTME score: {result.total400} / 400</div>}
          <p className="text-graphite/65 mt-2 text-sm">{result.correct} of {questions.length} correct{unanswered > 0 && ` · ${unanswered} left unanswered`}</p>
          <p className="text-sm mt-2 max-w-[460px] mx-auto text-graphite/70">{band.hint}</p>
          {prev && <p className="text-sm mt-3 font-semibold" data-testid="cbt-vs-last">{result.pct > prev.pct ? `Up ${result.pct - prev.pct} points from your last paper.` : result.pct < prev.pct ? `Down ${prev.pct - result.pct} points from your last paper. Work on the topics below.` : 'Level with your last paper.'}</p>}
          <div className="flex flex-wrap gap-3 justify-center mt-6">
            <button onClick={() => { setStep('pick'); setResult(null) }} className="press bg-cobalt text-white px-6 py-2.5 rounded-full font-bold text-sm">Take another paper</button>
            <Link to={cfg.progress} className="press border-2 border-line bg-white px-6 py-2.5 rounded-full font-bold text-sm">My progress</Link>
          </div>
        </div>
        {result.perSubject.length > 1 && (
          <section className="mb-8" data-testid="cbt-subjects"><h2 className="font-display text-lg font-extrabold mb-3">By subject</h2>
            <div className="grid sm:grid-cols-2 gap-3">{result.perSubject.map((s) => (
              <div key={s.code} className="bg-white border-2 border-line rounded-2xl p-4"><div className="flex justify-between items-baseline"><span className="font-bold text-sm">{nameOf(s.code)}</span><span className="font-extrabold">{s.score}%</span></div>
                <div className="h-2 rounded-full bg-line overflow-hidden mt-2"><div className={`h-full ${s.score >= 60 ? 'bg-mint' : 'bg-flame'}`} style={{ width: `${Math.max(3, s.score)}%` }} /></div>
                <div className="text-xs text-graphite/50 mt-1.5">{s.correct} of {s.total} correct</div></div>
            ))}</div>
          </section>
        )}
        {weak.length > 0 && (
          <section className="mb-8" data-testid="cbt-weak"><h2 className="font-display text-lg font-extrabold mb-1">Fix these first</h2><p className="text-sm text-graphite/60 mb-3">The topics that cost you the most marks. They are also added to your weak areas.</p>
            <div className="space-y-3">{weak.map((t) => (
              <div key={t.subject + t.topicId} className="bg-white border-2 border-line rounded-2xl p-4"><div className="font-bold">{t.topicTitle}</div><div className="text-xs text-graphite/55 mt-0.5">{nameOf(t.subject)} · {t.correct} of {t.total} right · {t.missed} missed</div>
                <TopicActions t={{ code: t.subject, topicId: t.topicId }} primary /></div>
            ))}</div>
          </section>
        )}
        {wrong.length > 0 && (<>
          <h2 className="font-display text-lg font-extrabold mb-3">Review · {wrong.length} to learn from</h2>
          <div className="space-y-3">{wrong.map(({ question, chosen, subject }) => (
            <div key={subject + question.id} className="bg-white border border-line rounded-2xl p-5">
              <div className="text-[11px] font-bold text-cobalt-deep mb-2">{nameOf(subject)} · {question.topicTitle}</div>
              <QuestionPassage question={question} />
              <div className="text-[15px] font-semibold mb-3 whitespace-pre-wrap">{question.prompt}</div>
              <QuestionImage question={question} />
              <div className="text-sm space-y-1.5">
                <div className="rounded-lg px-3 py-2 bg-mint-pale"><span className="font-mono text-xs mr-2">{String.fromCharCode(65 + question.correctIndex)}</span><OptionBody opt={question.options[question.correctIndex]} letter={String.fromCharCode(65 + question.correctIndex)} compact className="inline-block align-top" /><span className="text-mint font-semibold ml-2">correct</span></div>
                <div className="rounded-lg px-3 py-2 bg-rose-pale">{chosen === null ? <span className="text-rose font-semibold">Not answered</span> : (<><span className="font-mono text-xs mr-2">{String.fromCharCode(65 + chosen)}</span><OptionBody opt={question.options[chosen]} letter={String.fromCharCode(65 + chosen)} compact className="inline-block align-top" /><span className="text-rose font-semibold ml-2">your answer</span></>)}</div>
              </div>
              <p className="text-[13.5px] text-graphite/70 mt-3">{question.explanation}</p>
            </div>
          ))}</div>
        </>)}
      </div>
    )
  }

  // ---------- running ----------
  const q = questions[current]
  const answeredCount = answers.filter((a) => a !== null).length
  const unansweredCount = questions.length - answeredCount
  const low = remaining < 5 * 60 * 1000
  const codes = [...new Set(questions.map((x) => x.subject))]
  const firstOf = (code) => questions.findIndex((x) => x.subject === code)
  const choose = (i) => setAnswers((p) => p.map((a, idx) => (idx === current ? i : a)))
  const toggleFlag = () => setFlags((p) => p.map((f, idx) => (idx === current ? !f : f)))
  return (
    <div className="max-w-[760px] mx-auto px-5 sm:px-7 py-6 sm:py-10" data-testid="cbt-running">
      <div className="sticky top-14 z-10 bg-paper/95 backdrop-blur pt-3 -mx-5 px-5 sm:mx-0 sm:px-0 mb-4 border-b border-line">
        <div className="flex items-center justify-between pb-2.5">
          <div className="text-xs font-bold text-graphite/70">Question {current + 1} of {questions.length} · {answeredCount} answered</div>
          <div className="flex items-center gap-2">
            <button onClick={() => setCalc(true)} data-testid="cbt-calc" aria-label="Open calculator" className="press w-9 h-9 rounded-full bg-white border-2 border-line text-lg leading-none">🧮</button>
            <div data-testid="cbt-clock" className={`font-display text-base font-extrabold px-3.5 py-1 rounded-full num ${low ? 'bg-rose text-white urgent' : 'bg-night text-zest'}`}>{clock(remaining)}</div>
          </div>
        </div>
        <div className="h-1.5 -mx-5 sm:mx-0 bg-paper-2"><div className="h-full bg-zest transition-all" style={{ width: `${Math.round((answeredCount / questions.length) * 100)}%` }} /></div>
      </div>
      {codes.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-3 mb-1" role="tablist" aria-label="Subjects">{codes.map((c) => (
          <button key={c} role="tab" aria-selected={q.subject === c} onClick={() => setCurrent(firstOf(c))} data-testid={`cbt-tab-${c}`} className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap border ${q.subject === c ? 'bg-cobalt text-white border-cobalt font-bold' : 'bg-white border-line text-graphite/70'}`}>{nameOf(c)}</button>
        ))}</div>
      )}
      <div className="bg-white border border-line rounded-2xl p-5 sm:p-8">
        <div className="text-[11px] font-bold text-graphite/45 mb-3">{nameOf(q.subject)}</div>
        <QuestionPassage question={q} />
        <div className="flex justify-between items-start gap-3 mb-5">
          <div className="font-display text-base sm:text-lg font-semibold leading-relaxed whitespace-pre-wrap" data-testid="cbt-prompt">{q.prompt}</div>
          <button onClick={toggleFlag} aria-pressed={flags[current]} className={`text-xs px-2.5 py-1 rounded-full border flex-shrink-0 ${flags[current] ? 'bg-flame-pale border-flame text-flame font-bold' : 'border-line text-graphite/60'}`}>{flags[current] ? 'Flagged' : 'Flag'}</button>
        </div>
        <QuestionImage question={q} />
        <div className="space-y-2.5">{q.options.map((opt, i) => (
          <button key={i} data-testid={`cbt-opt-${i}`} onClick={() => choose(i)} className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3 text-left text-sm transition-colors ${answers[current] === i ? 'border-cobalt bg-cobalt-pale' : 'border-line hover:border-cobalt'}`}>
            <span className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${answers[current] === i ? 'bg-cobalt text-white' : 'bg-cobalt-pale text-cobalt-deep'}`}>{String.fromCharCode(65 + i)}</span>
            <OptionBody opt={opt} letter={String.fromCharCode(65 + i)} />
          </button>
        ))}</div>
        <div className="flex justify-between gap-3 mt-6">
          <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="press border-2 border-line px-5 py-2.5 rounded-full text-sm font-bold disabled:opacity-30">Previous</button>
          {current + 1 < questions.length ? <button onClick={() => setCurrent((c) => c + 1)} data-testid="cbt-next" className="press bg-cobalt text-white px-6 py-2.5 rounded-full text-sm font-bold">Next</button> : <button onClick={() => setConfirming(true)} className="press bg-flame text-white px-6 py-2.5 rounded-full text-sm font-bold">Finish</button>}
        </div>
      </div>
      <div className="mt-6">
        <div className="text-xs text-graphite/55 mb-2 flex gap-3 items-center">Jump to a question <span className="inline-flex items-center gap-1"><i className="w-3 h-3 rounded bg-mint inline-block" /> answered</span><span className="inline-flex items-center gap-1"><i className="w-3 h-3 rounded bg-rose inline-block" /> unanswered</span></div>
        {codes.map((c) => (
          <div key={c} className="mb-3">{codes.length > 1 && <div className="text-[11px] text-graphite/50 mb-1">{nameOf(c)}</div>}
            <div className="flex flex-wrap gap-1.5">{questions.map((x, i) => x.subject !== c ? null : (
              <button key={i} onClick={() => setCurrent(i)} data-testid={`cbt-jump-${i}`} data-answered={answers[i] !== null ? '1' : '0'} aria-label={`Question ${i + 1}${answers[i] !== null ? ', answered' : ', unanswered'}${flags[i] ? ', flagged' : ''}`}
                className={`w-9 h-9 rounded-lg font-bold text-xs border-2 relative ${i === current ? 'ring-2 ring-graphite ring-offset-1' : ''} ${answers[i] !== null ? 'bg-mint-pale border-mint text-mint' : 'bg-rose-pale border-rose/50 text-rose'}`}>
                {i + 1}{flags[i] && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-flame" />}
              </button>
            ))}</div></div>
        ))}
      </div>
      <div className="mt-8 text-center"><button onClick={() => setConfirming(true)} data-testid="cbt-submit" className="text-sm text-graphite/60 underline underline-offset-4">Submit paper</button></div>
      {calc && <MiniCalc onClose={() => setCalc(false)} />}
      {confirming && (
        <div className="fixed inset-0 z-20 bg-graphite/50 flex items-center justify-center px-5" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl p-6 max-w-[400px] w-full">
            <div className="font-display text-lg font-bold mb-2">Submit your paper?</div>
            <p className="text-sm text-graphite/70 mb-5">{unansweredCount > 0 ? `You have ${unansweredCount} unanswered question${unansweredCount === 1 ? '' : 's'}. They will be marked wrong.` : 'All questions answered.'}{flags.some(Boolean) && ` ${flags.filter(Boolean).length} flagged for review.`}</p>
            <div className="flex gap-3"><button onClick={() => setConfirming(false)} className="flex-1 border-2 border-line py-2.5 rounded-full text-sm font-bold">Keep going</button><button onClick={submit} data-testid="cbt-confirm" className="flex-1 bg-cobalt text-white py-2.5 rounded-full text-sm font-bold">Submit</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
