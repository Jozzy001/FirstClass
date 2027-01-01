import React, { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCourse, loadCourseQuestions } from '../data/courseData.js'
import { JAMB_SUBJECTS } from '../data/jambSubjects.js'
import { useLoaded } from '../lib/useLoaded.js'
import LoadingBlock from '../components/LoadingBlock.jsx'
import { recordTopicPractice, recordPast, getPastResults } from '../lib/store.js'
import { useCountUp } from '../lib/useMotion.js'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'
import { TopicActions } from './PostUtmeProgress.jsx'

/** The questions of one past paper, in the order they sit in the bank. */
export function paperQuestions(course, year) {
  const out = []
  for (const t of course.topics) for (const q of t.questions) {
    if (Number(q.year) === year && /^JAMB/i.test(String(q.source || ''))) out.push({ ...q, topicId: t.id, topicTitle: t.title })
  }
  return out
}

// One past paper from start to finish, with the answer and explanation after every question.
export default function JambPastYear() {
  const { code, year } = useParams()
  const yr = Number(year)
  const meta = getCourse(code)
  const loaded = useLoaded(meta ? () => loadCourseQuestions(code) : null, `past-${code}`)
  const questions = useMemo(() => (loaded.data ? paperQuestions(loaded.data, yr) : []), [loaded.data, yr])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [answers, setAnswers] = useState([]) // [{ q, choice }]
  const [done, setDone] = useState(false)
  const [round, setRound] = useState(0)
  const answered = answers.length
  const correct = answers.filter((a) => a.choice === a.q.correctIndex).length
  const pct = answered ? Math.round((correct / answered) * 100) : 0
  const shown = useCountUp(done ? pct : 0, { duration: 900 })
  const subject = JAMB_SUBJECTS.find((s) => s.code === code)?.name || code

  if (!meta) return <div className="max-w-[560px] mx-auto px-6 py-16 text-center"><Link to="/jamb/past" className="text-cobalt font-medium">← Past questions</Link></div>
  if (!loaded.data) return <LoadingBlock state={loaded} label="Loading the paper" />
  if (!questions.length) return <div className="max-w-[560px] mx-auto px-6 py-16 text-center" data-testid="past-empty"><p className="text-graphite/65 mb-3">No questions found for {subject} {year}.</p><Link to={`/jamb/past/${code}`} className="text-cobalt font-medium">← Pick another year</Link></div>

  function finish(list) {
    const byTopic = {}
    for (const a of list) {
      const t = (byTopic[a.q.topicId] ||= { topicId: a.q.topicId, topicTitle: a.q.topicTitle, correct: 0, total: 0 })
      t.total += 1; if (a.choice === a.q.correctIndex) t.correct += 1
    }
    for (const t of Object.values(byTopic)) recordTopicPractice({ courseCode: code, topicId: t.topicId, topicTitle: t.topicTitle, correct: t.correct, total: t.total, source: 'past' })
    const c = list.filter((a) => a.choice === a.q.correctIndex).length
    recordPast({ code, year: yr, correct: c, total: list.length, of: questions.length, pct: list.length ? Math.round((c / list.length) * 100) : 0 })
    setDone(true)
  }
  function next() {
    const list = [...answers, { q: questions[i], choice: picked }]
    setAnswers(list)
    if (i + 1 < questions.length) { setI(i + 1); setPicked(null) } else finish(list)
  }
  function stopEarly() {
    const list = picked !== null ? [...answers, { q: questions[i], choice: picked }] : answers
    if (!list.length) return
    setAnswers(list); finish(list)
  }
  function again() { setRound((r) => r + 1); setI(0); setPicked(null); setAnswers([]); setDone(false) }

  if (done) {
    const wrong = answers.filter((a) => a.choice !== a.q.correctIndex)
    const prevBest = getPastResults().filter((r) => r.code === code && r.year === yr).slice(1)
    const best = prevBest.length ? Math.max(...prevBest.map((r) => r.pct)) : null
    const topicMiss = {}
    wrong.forEach((a) => { const t = (topicMiss[a.q.topicId] ||= { topicId: a.q.topicId, title: a.q.topicTitle, n: 0 }); t.n += 1 })
    const weakTopics = Object.values(topicMiss).sort((a, b) => b.n - a.n).slice(0, 5)
    return (
      <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-10" data-testid="past-done" key={round}>
        <div className="text-center mb-7">
          <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50 mb-2">{subject} · JAMB {year}</div>
          <div className="font-display text-7xl font-extrabold num" data-testid="past-score">{shown}%</div>
          <p className="text-graphite/65 mt-1">{correct} of {answered} correct{answered < questions.length ? ` (you stopped after ${answered} of ${questions.length})` : ''}</p>
          {best !== null && <p className="text-sm font-semibold mt-2">{pct > best ? `A new best. Your old best was ${best}%.` : pct === best ? `Level with your best (${best}%).` : `Your best on this year is ${best}%.`}</p>}
        </div>
        {weakTopics.length > 0 && (
          <section className="mb-7" data-testid="past-weak"><h2 className="font-display text-lg font-extrabold mb-1">Topics to fix</h2><p className="text-sm text-graphite/60 mb-3">Where you lost the most marks in this paper.</p>
            <div className="space-y-3">{weakTopics.map((t) => (
              <div key={t.topicId} className="bg-white border-2 border-line rounded-2xl p-4"><div className="font-bold">{t.title}</div><div className="text-xs text-graphite/55">{t.n} missed</div><TopicActions t={{ code, topicId: t.topicId }} primary /></div>
            ))}</div></section>
        )}
        {wrong.length > 0 && (<section className="mb-7"><h2 className="font-display text-lg font-extrabold mb-3">Review · {wrong.length} to learn from</h2>
          <div className="space-y-3">{wrong.map((a) => (
            <div key={a.q.id} className="bg-white border border-line rounded-2xl p-5">
              <div className="text-[11px] font-bold text-cobalt-deep mb-2">{a.q.topicTitle}</div>
              <QuestionPassage question={a.q} /><div className="text-[15px] font-semibold mb-3 whitespace-pre-wrap">{a.q.prompt}</div><QuestionImage question={a.q} />
              <div className="text-[13px] text-rose mb-0.5">You chose: {typeof a.q.options[a.choice] === 'string' ? a.q.options[a.choice] : `option ${String.fromCharCode(65 + a.choice)}`}</div>
              <div className="text-[13px] text-mint font-semibold mb-2">Correct: {typeof a.q.options[a.q.correctIndex] === 'string' ? a.q.options[a.q.correctIndex] : `option ${String.fromCharCode(65 + a.q.correctIndex)}`}</div>
              <p className="text-[13.5px] text-graphite/70">{a.q.explanation}</p>
            </div>
          ))}</div></section>)}
        <div className="grid gap-3">
          <button onClick={again} className="press bg-cobalt text-white py-3.5 rounded-2xl font-extrabold">Sit this paper again</button>
          <Link to={`/jamb/past/${code}`} className="press text-center border-2 border-line bg-white py-3 rounded-2xl font-bold">Pick another year</Link>
          <Link to="/jamb/progress" className="text-center text-sm text-graphite/60 font-medium py-2">My progress</Link>
        </div>
      </div>
    )
  }

  const q = questions[i]
  return (
    <div className="max-w-[620px] mx-auto px-5 sm:px-7 py-8" data-testid="past-question" key={round}>
      <div className="flex justify-between items-center text-xs text-graphite/55 mb-3"><span className="font-semibold">{subject} · JAMB {year}</span><span>Question {i + 1} of {questions.length}</span></div>
      <div className="h-1.5 rounded-full bg-line mb-5 overflow-hidden"><div className="h-full bg-cobalt transition-all" style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <div className="bg-white border border-line rounded-2xl p-5 sm:p-7">
        <QuestionPassage question={q} />
        <div className="font-display text-[18px] font-semibold mb-5 leading-relaxed whitespace-pre-wrap" data-testid="past-prompt">{q.prompt}</div>
        <QuestionImage question={q} />
        <div className="space-y-2.5">{q.options.map((opt, n) => {
          const isCorrect = n === q.correctIndex, isSel = n === picked
          let cls = 'border-line hover:border-cobalt'
          if (picked !== null && isCorrect) cls = 'border-mint bg-mint-pale'
          else if (picked !== null && isSel) cls = 'border-rose bg-rose-pale'
          return (
            <button key={n} onClick={() => picked === null && setPicked(n)} data-testid={`past-opt-${n}`} data-correct={isCorrect ? '1' : '0'} className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3.5 text-left text-[15px] transition-colors min-h-[48px] ${cls} ${picked !== null && isSel && !isCorrect ? 'shake' : ''}`}>
              <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs bg-cobalt-pale text-cobalt-deep flex-shrink-0">{String.fromCharCode(65 + n)}</span>
              <OptionBody opt={opt} letter={String.fromCharCode(65 + n)} />
              {picked !== null && isCorrect && <span className="text-mint font-bold ml-auto" aria-hidden="true">✓</span>}
              {picked !== null && isSel && !isCorrect && <span className="text-rose font-bold ml-auto" aria-hidden="true">✗</span>}
            </button>
          )
        })}</div>
        {picked !== null && (<>
          <div className="feedback-in mt-5 bg-paper-2 rounded-lg px-4 py-3.5 text-[14px] text-graphite/80 leading-relaxed" data-testid="past-explanation"><strong className="text-graphite">{picked === q.correctIndex ? 'Correct. ' : 'Not quite. '}</strong>{q.explanation}</div>
          <button onClick={next} data-testid="past-next" className="press mt-4 w-full bg-cobalt text-white py-3.5 rounded-xl font-bold text-sm">{i + 1 < questions.length ? 'Next question' : 'See my results'}</button>
        </>)}
      </div>
      {(answered > 0 || picked !== null) && <div className="text-center mt-5"><button onClick={stopEarly} data-testid="past-stop" className="text-sm text-graphite/60 underline underline-offset-4">Finish now and see my score</button></div>}
    </div>
  )
}
