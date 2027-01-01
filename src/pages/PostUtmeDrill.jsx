import React, { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCourse } from '../data/courseData.js'
import { generateSet, hasDrill } from '../lib/practiceGen.js'
import { topicHasLesson } from '../lib/lessons.js'
import { getTopicRuns, recordTopicPractice } from '../lib/store.js'
import { topicReport } from '../lib/postUtmeProgress.js'
import { useCountUp } from '../lib/useMotion.js'

const SET_SIZE = 10

// A fresh set of 10 questions on one topic, made in the style of the real Post-UTME papers.
// Each answer shows a worked explanation straight away, and the end screen shows before and after.
export default function PostUtmeDrill() {
  const { code, topicId } = useParams()
  const course = getCourse(code)
  const topic = course?.topics.find((t) => t.id === topicId)
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)
  const questions = useMemo(() => (topic && hasDrill(code, topicId) ? generateSet(code, topicId, SET_SIZE) : []), [code, topicId, round])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [answers, setAnswers] = useState([]) // [{ q, choice }]
  const [done, setDone] = useState(null) // { before, after }
  const score = answers.filter((a) => a.choice === a.q.correctIndex).length
  const shownPct = useCountUp(done ? Math.round((score / questions.length) * 100) : 0, { duration: 900 })

  if (!course || !topic || !questions.length) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-16 text-center" data-testid="drill-missing">
        <p className="text-graphite/65 mb-4">There are no generated questions for this topic yet.</p>
        <Link to={`/course/${code}/practice/${topicId}`} className="text-cobalt font-medium">Practise the real past questions instead</Link>
      </div>
    )
  }

  const lesson = topicHasLesson(code, topicId)
  const back = `/jamb/subject/${code}`

  function restart() {
    setRound((r) => r + 1); setI(0); setPicked(null); setAnswers([]); setDone(null); setStarted(true)
  }

  function choose(idx) {
    if (picked !== null) return
    setPicked(idx)
  }

  function next() {
    const nextAnswers = [...answers, { q: questions[i], choice: picked }]
    setAnswers(nextAnswers)
    if (i + 1 < questions.length) { setI(i + 1); setPicked(null); return }
    const correct = nextAnswers.filter((a) => a.choice === a.q.correctIndex).length
    const before = topicReport(getTopicRuns().filter((r) => r.courseCode === code && r.topicId === topicId))
    recordTopicPractice({ courseCode: code, topicId, topicTitle: topic.title, correct, total: nextAnswers.length, source: 'drill' })
    const after = topicReport(getTopicRuns().filter((r) => r.courseCode === code && r.topicId === topicId))
    setDone({ before, after })
  }

  if (!started) {
    const prev = topicReport(getTopicRuns().filter((r) => r.courseCode === code && r.topicId === topicId))
    return (
      <div className="max-w-[600px] mx-auto px-5 sm:px-7 py-10" data-testid="drill-intro">
        <Link to={back} className="text-sm text-graphite/60 font-medium">← {course.title}</Link>
        <div className="hero-glow text-white rounded-3xl p-6 sm:p-8 mt-4 mb-5 relative overflow-hidden">
          <span className="chip bg-zest text-night mb-3">Fresh questions</span>
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.08] mb-2 relative">{topic.title}</h1>
          <p className="text-white/80 text-[15px] leading-relaxed relative">10 new questions in the style of the real papers. You see the working after every answer, so each mistake teaches you something.</p>
        </div>
        {prev.attempts > 0 && (
          <div className="bg-white border border-line rounded-2xl p-4 mb-4 text-[14px]" data-testid="drill-history">
            You have done this topic {prev.attempts} time{prev.attempts === 1 ? '' : 's'}. Your recent score is <strong>{prev.recent}%</strong>
            {prev.change !== null && prev.change !== 0 && <>, {prev.change > 0 ? 'up' : 'down'} {Math.abs(prev.change)} points from your first try</>}.
          </div>
        )}
        <div className="grid gap-3">
          {lesson && (
            <Link to={`/course/${code}/read/${topicId}`} className="press block bg-white border-2 border-line hover:border-cobalt/50 rounded-2xl p-4" data-testid="drill-learn-first">
              <div className="font-display font-bold text-[16px]">New to this topic? Read the lesson first</div>
              <div className="text-[13px] text-graphite/60 mt-0.5">A short step-by-step lesson with exercises. Then come back and test yourself.</div>
            </Link>
          )}
          <button onClick={() => setStarted(true)} data-testid="drill-start" className="press w-full bg-cobalt text-white py-4 rounded-2xl font-extrabold text-[16px]">Start 10 questions</button>
        </div>
      </div>
    )
  }

  if (done) {
    const wrong = answers.filter((a) => a.choice !== a.q.correctIndex)
    const pctNow = Math.round((score / questions.length) * 100)
    const lastBefore = done.before.attempts > 1 ? done.before : null
    return (
      <div className="max-w-[600px] mx-auto px-5 sm:px-7 py-10" data-testid="drill-done">
        <div className="text-center mb-6">
          <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50 mb-2">{topic.title}</div>
          <div className="font-display text-6xl font-extrabold num" data-testid="drill-score">{shownPct}%</div>
          <p className="text-graphite/65 mt-1">{score} of {questions.length} correct</p>
          <p className={`font-semibold mt-3 ${pctNow >= 70 ? 'text-mint' : 'text-flame'}`}>
            {pctNow >= 90 ? 'Excellent. You own this topic.' : pctNow >= 70 ? 'Good work. A few more rounds and it is solid.' : pctNow >= 50 ? 'You are getting there. Read the working below, then try again.' : 'This topic needs more work. Read the lesson, then try a new set.'}
          </p>
        </div>

        {done.after.attempts >= 2 && (
          <div className="bg-white border-2 border-line rounded-2xl p-4 mb-5" data-testid="drill-improvement">
            <div className="text-[12px] font-bold uppercase tracking-wide text-graphite/50 mb-2">Your progress on this topic</div>
            <div className="flex items-center gap-3 text-[15px]">
              <span>First try <strong>{done.after.first}%</strong></span><span aria-hidden="true">→</span><span>Now <strong>{done.after.recent}%</strong></span>
              <span className={`ml-auto font-extrabold ${done.after.change > 0 ? 'text-mint' : done.after.change < 0 ? 'text-rose' : 'text-graphite/50'}`}>{done.after.change > 0 ? '+' : ''}{done.after.change} points</span>
            </div>
            {lastBefore && lastBefore.recent !== done.after.recent && (
              <div className="text-[12.5px] text-graphite/55 mt-1.5">Before this set your recent score was {lastBefore.recent}%.</div>
            )}
          </div>
        )}

        {wrong.length > 0 && (
          <section className="mb-6" data-testid="drill-review">
            <h2 className="font-display text-lg font-extrabold mb-3">Learn from these {wrong.length}</h2>
            <div className="space-y-3">
              {wrong.map((a, n) => (
                <div key={a.q.id} className="bg-white border border-line rounded-2xl p-4">
                  <div className="font-semibold text-[15px] mb-2">{a.q.prompt}</div>
                  <div className="text-[13px] text-rose mb-0.5">You chose: {a.q.options[a.choice]}</div>
                  <div className="text-[13px] text-mint font-semibold mb-2">Correct answer: {a.q.options[a.q.correctIndex]}</div>
                  <div className="text-[13px] text-graphite/75 bg-paper-2 rounded-lg px-3 py-2.5 leading-relaxed">{a.q.explanation}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-3">
          <button onClick={restart} data-testid="drill-again" className="press w-full bg-cobalt text-white py-3.5 rounded-2xl font-extrabold">Try 10 new questions</button>
          {lesson && pctNow < 70 && <Link to={`/course/${code}/read/${topicId}`} className="press text-center border-2 border-cobalt/30 bg-cobalt-pale text-cobalt-deep py-3 rounded-2xl font-bold">Read the lesson</Link>}
          <Link to="/postutme/progress" data-testid="drill-to-progress" className="press text-center border-2 border-line bg-white py-3 rounded-2xl font-bold">See my weak areas and progress</Link>
          <Link to={back} className="text-center text-sm text-graphite/60 font-medium py-2">Back to {course.title}</Link>
        </div>
      </div>
    )
  }

  const q = questions[i]
  return (
    <div className="max-w-[620px] mx-auto px-5 sm:px-7 py-8" data-testid="drill-question">
      <div className="flex justify-between items-center text-xs text-graphite/55 mb-3">
        <span className="font-semibold">{topic.title}</span><span>Question {i + 1} of {questions.length}</span>
      </div>
      <div className="h-1.5 rounded-full bg-line mb-5 overflow-hidden"><div className="h-full bg-cobalt transition-all" style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <div className="bg-white border border-line rounded-2xl p-5 sm:p-7">
        <div className="font-display text-[18px] font-semibold mb-5 leading-relaxed whitespace-pre-wrap" data-testid="drill-prompt">{q.prompt}</div>
        <div className="space-y-2.5">
          {q.options.map((opt, n) => {
            const isCorrect = n === q.correctIndex, isSel = n === picked
            let cls = 'border-line hover:border-cobalt'
            if (picked !== null && isCorrect) cls = 'border-mint bg-mint-pale'
            else if (picked !== null && isSel) cls = 'border-rose bg-rose-pale'
            return (
              <button key={n} onClick={() => choose(n)} data-testid={`drill-opt-${n}`} data-correct={isCorrect ? '1' : '0'} className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3.5 text-left text-[15px] transition-colors min-h-[48px] ${cls} ${picked !== null && isSel && !isCorrect ? 'shake' : ''}`}>
                <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs bg-cobalt-pale text-cobalt-deep flex-shrink-0">{String.fromCharCode(65 + n)}</span>
                <span className="flex-1">{opt}</span>
                {picked !== null && isCorrect && <span className="text-mint font-bold" aria-hidden="true">✓</span>}
                {picked !== null && isSel && !isCorrect && <span className="text-rose font-bold" aria-hidden="true">✗</span>}
              </button>
            )
          })}
        </div>
        {picked !== null && (
          <>
            <div className="feedback-in mt-5 bg-paper-2 rounded-lg px-4 py-3.5 text-[14px] text-graphite/80 leading-relaxed" data-testid="drill-explanation">
              <strong className="text-graphite">{picked === q.correctIndex ? 'Correct. ' : 'Not quite. '}</strong>{q.explanation}
            </div>
            <button onClick={next} data-testid="drill-next" className="press mt-4 w-full bg-cobalt text-white py-3.5 rounded-xl font-bold text-sm">{i + 1 < questions.length ? 'Next question' : 'See my results'}</button>
          </>
        )}
      </div>
    </div>
  )
}
