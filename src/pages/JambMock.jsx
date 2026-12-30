import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { loadCourseQuestions } from '../data/courseData.js'
import { JAMB_SUBJECTS, jambSubject } from '../data/jambSubjects.js'
import { topicHasLesson } from '../lib/lessons.js'
import {
  MOCK_SIZES, UTME_MINUTES, countFor, mockMinutes, buildMock, scoreUtme, bandFor
} from '../lib/jambMock.js'
import { saveDraft, loadDraft, clearDraft, recordMock, getMockHistory } from '../lib/store.js'
import { useCountUp } from '../lib/useMotion.js'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'

const DRAFT = 'JAMB-MOCK'
const nameOf = (code) => jambSubject(code)?.name || code

function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h ? h + ':' : ''}${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function JambMock() {
  const [params] = useSearchParams()
  const startSubject = jambSubject(params.get('subject')) ? params.get('subject') : null

  const [mode, setMode] = useState(startSubject ? 'single' : 'utme') // utme | single
  const [single, setSingle] = useState(startSubject || 'JENG')
  const [others, setOthers] = useState([]) // three subjects besides English
  const [sizeId, setSizeId] = useState('full')
  const [phase, setPhase] = useState('intro') // intro | running | done
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState([])
  const [flags, setFlags] = useState([])
  const [current, setCurrent] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [limitMs, setLimitMs] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [confirming, setConfirming] = useState(false)
  const [result, setResult] = useState(null)
  const [resumable, setResumable] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [history, setHistory] = useState(() => getMockHistory())
  const submittedRef = useRef(false)
  const shownScore = result ? (result.total400 ?? result.perSubject[0]?.score ?? 0) : 0
  const shown = useCountUp(phase === 'done' ? shownScore : 0, { duration: 1100 })

  useEffect(() => {
    const d = loadDraft(DRAFT)
    if (d && Array.isArray(d.ids) && d.limitMs && Date.now() - d.startedAt < d.limitMs) setResumable(d)
    else if (d) clearDraft(DRAFT)
  }, [])

  useEffect(() => {
    if (phase !== 'running') return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase])

  const remaining = phase === 'running' ? limitMs - (now - startedAt) : limitMs
  useEffect(() => {
    if (phase === 'running' && remaining <= 0) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remaining])

  useEffect(() => {
    if (phase !== 'running') return
    saveDraft(DRAFT, { ids: questions.map((q) => q.id), subjects: questions.map((q) => q.subject), answers, flags, current, startedAt, limitMs })
  }, [phase, questions, answers, flags, current, startedAt, limitMs])

  const subjects = mode === 'utme' ? ['JENG', ...others] : [single]
  const utmeReady = mode !== 'utme' || others.length === 3

  function begin(qs, ans, fl, cur, started, limit) {
    submittedRef.current = false
    setQuestions(qs); setAnswers(ans); setFlags(fl); setCurrent(cur)
    setStartedAt(started); setLimitMs(limit); setNow(Date.now())
    setConfirming(false); setResult(null); setPhase('running')
  }

  async function start() {
    if (!utmeReady) return
    setBusy(true); setError(null)
    try {
      const loaded = await Promise.all(subjects.map((c) => loadCourseQuestions(c)))
      const qs = subjects.flatMap((c, i) => buildMock(c, loaded[i], countFor(c, mode === 'utme' ? 'full' : sizeId)))
      const limit = (mode === 'utme' ? UTME_MINUTES : mockMinutes(qs.length)) * 60000
      begin(qs, new Array(qs.length).fill(null), new Array(qs.length).fill(false), 0, Date.now(), limit)
    } catch {
      setError('We could not load the questions. Check your internet connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function resume() {
    setBusy(true); setError(null)
    try {
      const d = resumable
      const codes = [...new Set(d.subjects)]
      const loaded = await Promise.all(codes.map((c) => loadCourseQuestions(c)))
      const index = {}
      loaded.forEach((course, i) => course.topics.forEach((t) => t.questions.forEach((q) => { index[q.id] = { ...q, topicId: t.id, topicTitle: t.title, subject: codes[i] } })))
      const qs = d.ids.map((id) => index[id])
      if (qs.some((q) => !q)) { clearDraft(DRAFT); setResumable(null); setError('That paper is out of date, so it was cleared. Start a new one.'); return }
      setResumable(null)
      begin(qs.map((q, i) => ({ ...q, section: '' , subject: d.subjects[i] })), d.answers, d.flags || new Array(qs.length).fill(false), Math.min(d.current || 0, qs.length - 1), d.startedAt, d.limitMs)
    } catch {
      setError('We could not load the paper. Check your internet connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  function submit() {
    if (submittedRef.current) return
    submittedRef.current = true
    const scored = scoreUtme(questions, answers)
    const multi = scored.perSubject.length > 1
    const durationSec = Math.min(Math.round(limitMs / 1000), Math.round((Date.now() - startedAt) / 1000))
    setHistory(recordMock({
      subjects: scored.perSubject.map((s) => s.code),
      subject: scored.perSubject[0].code,
      score: scored.total400 ?? scored.perSubject[0].score,
      max: scored.total400 !== null ? 400 : 100,
      bySubject: scored.perSubject.map((s) => ({ code: s.code, score: s.score })),
      total: questions.length,
      durationSec,
      multi
    }))
    clearDraft(DRAFT)
    setResult(scored)
    setPhase('done')
  }

  // ---------- intro ----------
  if (phase === 'intro') {
    const count = mode === 'utme' ? 180 : countFor(single, sizeId)
    const minutes = mode === 'utme' ? UTME_MINUTES : mockMinutes(count)
    const optional = JAMB_SUBJECTS.filter((s) => s.code !== 'JENG')
    const toggle = (code) => setOthers((p) => (p.includes(code) ? p.filter((c) => c !== code) : p.length < 3 ? [...p, code] : p))
    return (
      <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-12 sm:py-16" data-testid="mock-intro">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">JAMB mock exam</div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">Timed like the real UTME</h1>
        <p className="text-graphite/60 mb-6">Answers are shown only after you submit. Every paper is a fresh mix of real past questions.</p>

        <div className="grid grid-cols-2 gap-3 mb-6" role="radiogroup" aria-label="Kind of mock">
          {[['utme', 'Full UTME', '4 subjects · 180 questions · 2 hours · score out of 400'], ['single', 'One subject', 'Drill a single subject · score out of 100']].map(([id, label, text]) => (
            <button key={id} role="radio" aria-checked={mode === id} data-testid={`mock-mode-${id}`} onClick={() => setMode(id)}
              className={`text-left border-2 rounded-2xl p-4 ${mode === id ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white'}`}>
              <div className="font-display font-semibold">{label}</div>
              <div className="text-xs text-graphite/55 mt-1">{text}</div>
            </button>
          ))}
        </div>

        {mode === 'utme' ? (
          <div className="mb-6" data-testid="mock-utme-pick">
            <div className="text-sm font-medium mb-1">Your four subjects</div>
            <p className="text-xs text-graphite/55 mb-3">Use of English is compulsory. Pick three more ({others.length}/3).</p>
            <div className="flex flex-wrap gap-2">
              <span className="px-4 py-2 rounded-full border-2 border-graphite bg-graphite text-white text-sm">Use of English</span>
              {optional.map((s) => (
                <button key={s.code} aria-pressed={others.includes(s.code)} data-testid={`mock-pick-${s.code}`} onClick={() => toggle(s.code)}
                  className={`px-4 py-2 rounded-full border-2 text-sm ${others.includes(s.code) ? 'border-cobalt bg-cobalt-pale text-cobalt-deep font-medium' : 'border-line bg-white'}`}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <label className="text-sm font-medium block mb-2" htmlFor="mock-subject">Subject</label>
            <select id="mock-subject" value={single} onChange={(e) => setSingle(e.target.value)} data-testid="mock-subject"
              className="w-full border border-line rounded px-3.5 py-3 text-sm bg-white mb-4">
              {JAMB_SUBJECTS.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
            <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Paper length">
              {MOCK_SIZES.map((z) => (
                <button key={z.id} role="radio" aria-checked={sizeId === z.id} data-testid={`mock-size-${z.id}`} onClick={() => setSizeId(z.id)}
                  className={`text-left border-2 rounded-2xl p-4 ${sizeId === z.id ? 'border-cobalt bg-cobalt-pale' : 'border-line bg-white'}`}>
                  <div className="font-display font-semibold">{z.label}</div>
                  <div className="text-xs text-graphite/55 mt-1">{countFor(single, z.id)} questions · {mockMinutes(countFor(single, z.id))} min</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <ul className="text-sm text-graphite/70 space-y-2 mb-7 list-disc pl-5">
          <li>Move between questions and flag the ones to revisit.</li>
          <li>The clock keeps running if you leave. Your progress is saved on this device.</li>
          <li>You get your score, then the topics that cost you marks, each with a lesson or practice.</li>
        </ul>

        {resumable && (
          <div className="bg-flame-pale border border-flame/30 rounded-lg p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm"><strong>You have an unfinished paper.</strong> {clock(resumable.limitMs - (Date.now() - resumable.startedAt))} left.</div>
            <div className="flex gap-2">
              <button onClick={resume} disabled={busy} className="bg-flame text-white px-4 py-2 rounded text-sm font-medium">Resume</button>
              <button onClick={() => { clearDraft(DRAFT); setResumable(null) }} className="border border-line bg-white px-4 py-2 rounded text-sm font-medium">Discard</button>
            </div>
          </div>
        )}
        {error && <p className="text-sm text-rose mb-3" role="alert">{error}</p>}

        <button onClick={start} disabled={!utmeReady || busy} data-testid="mock-start" className="press w-full bg-cobalt text-white py-3.5 rounded font-medium disabled:opacity-40">
          {busy ? 'Preparing your paper…' : utmeReady ? `Start the ${count}-question paper` : 'Pick three more subjects to start'}
        </button>
        <Link to="/jamb" className="block text-center text-sm text-graphite/50 mt-2 py-3">← Back to JAMB prep</Link>

        {history.length > 0 && (
          <div className="mt-8" data-testid="mock-history">
            <h2 className="font-display text-lg font-semibold mb-3">Your recent papers</h2>
            <div className="space-y-2">
              {history.slice(0, 5).map((h, i) => (
                <div key={h.at + '-' + i} className="bg-white border border-line rounded-lg px-4 py-3 flex justify-between gap-3 text-sm">
                  <span className="text-graphite/60">{new Date(h.at).toLocaleDateString()} · {h.multi ? 'Full UTME' : nameOf(h.subject)}</span>
                  <span className="font-mono font-medium flex-shrink-0">{h.score}/{h.max || 100}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ---------- result ----------
  if (phase === 'done' && result) {
    const multi = result.perSubject.length > 1
    const overall100 = multi ? Math.round(result.perSubject.reduce((n, s) => n + s.score, 0) / result.perSubject.length) : result.perSubject[0].score
    const band = bandFor(overall100)
    const weak = result.perSubject.flatMap((s) => s.weak).sort((a, b) => b.missed - a.missed).slice(0, 8)
    const wrong = result.perSubject.flatMap((s) => s.wrong.map((w) => ({ ...w, subject: s.code })))
    const prev = history[1] && history[1].max === history[0]?.max ? history[1] : null
    const mine = result.total400 ?? result.perSubject[0].score
    const unanswered = wrong.filter((w) => w.chosen === null).length
    const correct = result.perSubject.reduce((n, s) => n + s.correct, 0)
    return (
      <div className="max-w-[760px] mx-auto px-5 sm:px-7 py-12 sm:py-16" data-testid="mock-result">
        <div className="text-center mb-10">
          <div className="font-mono text-xs tracking-wider text-flame uppercase mb-4">{multi ? 'Full UTME' : nameOf(result.perSubject[0].code)} · Mock complete</div>
          <div className="font-display text-7xl font-bold leading-none num" data-testid="mock-score">
            {shown}<span className="text-2xl text-graphite/40">/{multi && result.total400 !== null ? 400 : 100}</span>
          </div>
          <div className="font-display text-xl font-semibold mt-3 text-cobalt">{band.label}</div>
          <p className="text-graphite/60 mt-2 text-sm">{correct} of {questions.length} correct{unanswered > 0 && ` · ${unanswered} left unanswered`}</p>
          <p className="text-sm mt-3 max-w-[460px] mx-auto text-graphite/70">{band.hint}</p>
          {!multi && (
            <p className="text-xs mt-3 text-graphite/50 max-w-[460px] mx-auto">The UTME adds four subjects, 100 each, for 400. Scoring this well in all four would put you near {mine * 4}.</p>
          )}
          {prev && (
            <p className="text-sm mt-3 font-medium">
              {mine > prev.score ? `Up ${mine - prev.score} from your last paper.` : mine < prev.score ? `Down ${prev.score - mine} from your last paper. Work on the topics below.` : 'Level with your last paper.'}
            </p>
          )}
          <div className="flex flex-wrap gap-3 justify-center mt-7">
            <button onClick={() => { setPhase('intro'); setResult(null) }} className="bg-cobalt text-white px-5 py-2.5 rounded font-medium text-sm">Take another paper</button>
            <Link to="/jamb" className="border border-line bg-white px-5 py-2.5 rounded font-medium text-sm">Back to JAMB prep</Link>
          </div>
        </div>

        {multi && (
          <section className="mb-10" data-testid="mock-subjects">
            <h2 className="font-display text-lg font-semibold mb-3">Your subjects</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {result.perSubject.map((s) => (
                <div key={s.code} className="bg-white border border-line rounded-lg p-4">
                  <div className="flex justify-between items-baseline">
                    <span className="font-medium text-sm">{nameOf(s.code)}</span>
                    <span className="font-mono font-medium">{s.score}/100</span>
                  </div>
                  <div className="h-1.5 rounded bg-paper-2 overflow-hidden mt-2"><div className={`h-full ${s.score >= 60 ? 'bg-mint' : 'bg-rose'}`} style={{ width: `${s.score}%` }} /></div>
                  <div className="text-xs text-graphite/50 mt-1.5">{s.correct} of {s.total} correct</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {weak.length > 0 && (
          <section className="mb-10" data-testid="mock-weak">
            <h2 className="font-display text-lg font-semibold mb-1">Fix these first</h2>
            <p className="text-sm text-graphite/60 mb-3">The topics that cost you the most marks, worst first.</p>
            <div className="space-y-2">
              {weak.map((t) => (
                <div key={t.subject + t.topicId} className="bg-white border border-line rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3" data-testid={`weak-${t.topicId}`}>
                  <div>
                    <div className="font-medium text-sm">{t.topicTitle}</div>
                    <div className="text-xs text-graphite/55 mt-0.5">{multi ? nameOf(t.subject) + ' · ' : ''}{t.correct} of {t.total} right · {t.missed} missed</div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {topicHasLesson(t.subject, t.topicId) && (
                      <Link to={`/course/${t.subject}/read/${t.topicId}`} className="bg-cobalt text-white px-3.5 py-2 rounded text-xs font-medium">Read lesson</Link>
                    )}
                    <Link to={`/course/${t.subject}/practice/${t.topicId}`} className="border border-line px-3.5 py-2 rounded text-xs font-medium">Practise</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {wrong.length > 0 && (
          <>
            <h2 className="font-display text-lg font-semibold mb-3">Review · {wrong.length} to learn from</h2>
            <div className="space-y-3">
              {wrong.map(({ question, chosen, subject }) => (
                <div key={question.id} className="bg-white border border-line rounded-lg p-5">
                  <div className="font-mono text-[11px] text-cobalt-deep mb-2">{multi ? nameOf(subject) + ' · ' : ''}{question.topicTitle}</div>
                  <QuestionPassage question={question} />
                  <div className="text-[15px] font-medium mb-3 whitespace-pre-wrap">{question.prompt}</div>
                  <QuestionImage question={question} />
                  <div className="text-sm space-y-1.5">
                    <div className="rounded px-3 py-2 bg-mint-pale">
                      <span className="font-mono text-xs mr-2">{String.fromCharCode(65 + question.correctIndex)}</span>
                      <OptionBody opt={question.options[question.correctIndex]} letter={String.fromCharCode(65 + question.correctIndex)} compact className="inline-block align-top" />
                      <span className="text-mint font-medium ml-2">correct</span>
                    </div>
                    <div className="rounded px-3 py-2 bg-rose-pale">
                      {chosen === null ? (
                        <span className="text-rose font-medium">Not answered</span>
                      ) : (
                        <>
                          <span className="font-mono text-xs mr-2">{String.fromCharCode(65 + chosen)}</span>
                          <OptionBody opt={question.options[chosen]} letter={String.fromCharCode(65 + chosen)} compact className="inline-block align-top" />
                          <span className="text-rose font-medium ml-2">your answer</span>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[13.5px] text-graphite/70 mt-3">{question.explanation}</p>
                </div>
              ))}
            </div>
          </>
        )}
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
    <div className="max-w-[760px] mx-auto px-5 sm:px-7 py-6 sm:py-10" data-testid="mock-running">
      <div className="sticky top-14 z-10 bg-paper/95 backdrop-blur pt-3 -mx-5 px-5 sm:mx-0 sm:px-0 mb-4 border-b border-line">
       <div className="flex items-center justify-between pb-2.5">
        <div className="text-xs font-bold text-graphite/70">
          Question {current + 1} of {questions.length} · {answeredCount} answered
        </div>
        <div data-testid="mock-clock" className={`font-display text-base font-extrabold px-3.5 py-1 rounded-full num ${low ? 'bg-rose text-white urgent' : 'bg-night text-zest'}`}>
          {clock(remaining)}
        </div>
       </div>
       <div className="h-1.5 -mx-5 sm:mx-0 bg-paper-2"><div className="h-full bg-zest transition-all" style={{ width: `${Math.round((answeredCount / questions.length) * 100)}%` }} /></div>
      </div>

      {codes.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-3 mb-1" role="tablist" aria-label="Subjects">
          {codes.map((c) => (
            <button key={c} role="tab" aria-selected={q.subject === c} onClick={() => setCurrent(firstOf(c))} data-testid={`mock-tab-${c}`}
              className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap border ${q.subject === c ? 'bg-cobalt text-white border-cobalt font-bold' : 'bg-white border-line text-graphite/70'}`}>
              {nameOf(c)}
            </button>
          ))}
        </div>
      )}

      <div className="bg-white border border-line rounded-2xl p-5 sm:p-8">
        <div className="font-mono text-[11px] text-graphite/45 mb-3">{nameOf(q.subject)}{q.section ? ` · ${q.section}` : ''}</div>
        <QuestionPassage question={q} />
        <div className="flex justify-between items-start gap-3 mb-5">
          <div className="font-display text-base sm:text-lg font-semibold leading-relaxed whitespace-pre-wrap">{q.prompt}</div>
          <button onClick={toggleFlag} aria-pressed={flags[current]}
            className={`text-xs px-2.5 py-1 rounded border flex-shrink-0 ${flags[current] ? 'bg-flame-pale border-flame text-flame font-medium' : 'border-line text-graphite/60'}`}>
            {flags[current] ? 'Flagged' : 'Flag'}
          </button>
        </div>
        <QuestionImage question={q} />
        <div className="space-y-2.5">
          {q.options.map((opt, i) => (
            <button key={i} data-testid={`mock-opt-${i}`} onClick={() => choose(i)}
              className={`w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3 text-left text-sm transition-colors ${answers[current] === i ? 'border-cobalt bg-cobalt-pale' : 'border-line hover:border-cobalt'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${answers[current] === i ? 'bg-cobalt text-white' : 'bg-cobalt-pale text-cobalt-deep'}`}>
                {String.fromCharCode(65 + i)}
              </span>
              <OptionBody opt={opt} letter={String.fromCharCode(65 + i)} />
            </button>
          ))}
        </div>
        <div className="flex justify-between gap-3 mt-6">
          <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="border border-line px-5 py-2.5 rounded text-sm font-medium disabled:opacity-30">Previous</button>
          {current + 1 < questions.length ? (
            <button onClick={() => setCurrent((c) => c + 1)} data-testid="mock-next" className="bg-cobalt text-white px-5 py-2.5 rounded text-sm font-medium">Next</button>
          ) : (
            <button onClick={() => setConfirming(true)} className="bg-flame text-white px-5 py-2.5 rounded text-sm font-medium">Finish</button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <div className="text-xs text-graphite/50 mb-2">Jump to a question</div>
        {codes.map((c) => (
          <div key={c} className="mb-3">
            {codes.length > 1 && <div className="text-[11px] text-graphite/45 mb-1">{nameOf(c)}</div>}
            <div className="flex flex-wrap gap-1.5">
              {questions.map((x, i) => x.subject !== c ? null : (
                <button key={i} onClick={() => setCurrent(i)}
                  aria-label={`Question ${i + 1}${answers[i] !== null ? ', answered' : ''}${flags[i] ? ', flagged' : ''}`}
                  className={`w-9 h-9 rounded font-mono text-xs border relative ${i === current ? 'border-graphite bg-graphite text-white' : answers[i] !== null ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line bg-white text-graphite/60'}`}>
                  {i + 1}
                  {flags[i] && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-flame" />}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <button onClick={() => setConfirming(true)} data-testid="mock-submit" className="text-sm text-graphite/60 underline underline-offset-4">Submit paper</button>
      </div>

      {confirming && (
        <div className="fixed inset-0 z-20 bg-graphite/50 flex items-center justify-center px-5" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl p-6 max-w-[400px] w-full">
            <div className="font-display text-lg font-semibold mb-2">Submit your paper?</div>
            <p className="text-sm text-graphite/70 mb-5">
              {unansweredCount > 0 ? `You have ${unansweredCount} unanswered question${unansweredCount === 1 ? '' : 's'}. They will be marked wrong.` : 'All questions answered.'}
              {flags.some(Boolean) && ` ${flags.filter(Boolean).length} flagged for review.`}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirming(false)} className="flex-1 border border-line py-2.5 rounded text-sm font-medium">Keep going</button>
              <button onClick={submit} data-testid="mock-confirm" className="flex-1 bg-cobalt text-white py-2.5 rounded text-sm font-medium">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
