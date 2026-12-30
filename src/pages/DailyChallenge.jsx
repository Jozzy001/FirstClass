import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, loadCourseQuestions } from '../data/courseData.js'
import { useLoaded } from '../lib/useLoaded.js'
import LoadingBlock from '../components/LoadingBlock.jsx'
import Confetti from '../components/Confetti.jsx'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'
import { dayKey, getDaily, recordDaily } from '../lib/store.js'
import { DAILY_SIZE, XP_RULES, seededRandom, seededShuffle } from '../lib/gamify.js'
import { useCountUp } from '../lib/useMotion.js'

// Five questions a day, drawn from the student's own courses. The same student gets the same five all day
// (seeded by date and account), so closing the page and coming back never changes them.
async function buildDaily(codes, seed) {
  const rand = seededRandom(seed)
  const courses = seededShuffle(codes, rand).slice(0, DAILY_SIZE)
  const loaded = await Promise.all(courses.map((c) => loadCourseQuestions(c).catch(() => null)))
  const pools = loaded
    .filter(Boolean)
    .map((c) => ({
      code: c.code,
      items: seededShuffle(
        c.topics.flatMap((t) => t.questions.filter((q) => Array.isArray(q.options) && q.options.length >= 2).map((q) => ({ ...q, topicTitle: t.title, courseCode: c.code }))),
        rand
      )
    }))
    .filter((p) => p.items.length > 0)
  const picked = []
  for (let round = 0; picked.length < DAILY_SIZE && pools.some((p) => p.items.length > round); round++) {
    for (const p of pools) {
      if (picked.length < DAILY_SIZE && p.items[round]) picked.push(p.items[round])
    }
  }
  return picked
}

export default function DailyChallenge() {
  const { user, profile } = useAuth()
  const today = dayKey(new Date())
  const codes = (profile?.courses || []).filter((c) => getCourse(c))
  const already = getDaily()[today] || null

  const loaded = useLoaded(
    codes.length && !already ? () => buildDaily(codes, `${today}|${user?.uid || 'guest'}`) : null,
    `${today}|${codes.join(',')}`
  )

  const [i, setI] = useState(0)
  const [selected, setSelected] = useState(null)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState(null)
  const finalCorrect = result ? result.correct : already ? already.correct : 0
  const finalTotal = result ? result.total : already ? already.total : 0
  const xpEarned = finalCorrect * XP_RULES.dailyRight + XP_RULES.dailyFinish
  const xpShown = useCountUp(result || already ? xpEarned : 0, { duration: 900 })

  if (codes.length === 0) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-20 text-center">
        <p className="text-graphite/65 mb-4">Add a course that has questions to start your daily challenge.</p>
        <Link to="/add-courses" className="text-cobalt font-medium">Add courses</Link>
      </div>
    )
  }

  if (already || result) {
    return (
      <div className="max-w-[520px] mx-auto px-6 py-16 text-center" data-testid="daily-done">
        {result && finalCorrect >= 3 && <Confetti />}
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3">Daily challenge · {result ? 'Complete' : 'Done for today'}</div>
        <div className="font-display text-6xl font-bold mb-1 num">{finalCorrect}<span className="text-graphite/35 text-3xl"> / {finalTotal}</span></div>
        <p className="text-graphite/65 mb-6">
          {finalCorrect === finalTotal ? 'A clean sweep.' : finalCorrect >= Math.ceil(finalTotal / 2) ? 'Solid work.' : 'Every attempt builds the habit.'}
        </p>
        <div className="inline-block bg-flame-pale border border-flame/20 rounded-xl px-5 py-3 mb-7">
          <span className="font-display text-2xl font-bold text-flame">+{xpShown} XP</span>
        </div>
        <p className="text-sm text-graphite/60 mb-8">A new set of questions arrives tomorrow. Keep your streak going.</p>
        <div className="flex gap-3 justify-center">
          <Link to="/" className="press border border-line px-5 py-2.5 rounded font-medium text-sm">Dashboard</Link>
          <Link to="/achievements" className="press bg-cobalt text-white px-5 py-2.5 rounded font-medium text-sm">See my badges</Link>
        </div>
      </div>
    )
  }

  if (loaded.status !== 'ready') return <LoadingBlock state={loaded} label="Getting today's questions" />
  const questions = loaded.data
  if (!questions || questions.length === 0) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-20 text-center">
        <p className="text-graphite/65 mb-4">Your courses have no questions ready yet, so there is no challenge today.</p>
        <Link to="/" className="text-cobalt font-medium">Back to dashboard</Link>
      </div>
    )
  }

  const q = questions[i]

  function pick(idx) {
    if (selected !== null) return
    setSelected(idx)
    if (idx === q.correctIndex) setCorrect((c) => c + 1)
  }

  function next() {
    if (i + 1 < questions.length) {
      setI(i + 1)
      setSelected(null)
    } else {
      recordDaily(today, correct, questions.length)
      setResult({ correct, total: questions.length })
    }
  }

  return (
    <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-12" data-testid="daily-quiz">
      <div className="flex justify-between items-center text-xs text-graphite/55 mb-3">
        <span className="font-mono">Daily challenge · {q.courseCode}</span>
        <span>Question {i + 1} of {questions.length}</span>
      </div>
      <div className="h-1.5 bg-paper-2 rounded-full mb-6 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-flame rounded-full transition-all duration-500" style={{ width: `${((i + (selected !== null ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <div className="bg-white border border-line rounded-2xl p-6 sm:p-8">
        <QuestionPassage question={q} />
        <div className="font-display text-lg font-semibold mb-6 leading-relaxed whitespace-pre-wrap">{q.prompt}</div>
        <QuestionImage question={q} />
        <div className="space-y-2.5">
          {q.options.map((opt, oi) => {
            const isCorrect = oi === q.correctIndex
            const isSel = oi === selected
            let cls = 'border-line hover:border-cobalt'
            if (selected !== null && isCorrect) cls = 'border-mint bg-mint-pale'
            else if (selected !== null && isSel) cls = 'border-rose bg-rose-pale'
            return (
              <button
                key={oi}
                onClick={() => pick(oi)}
                className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3.5 text-left text-sm transition-colors min-h-[48px] ${cls} ${selected !== null && isSel && !isCorrect ? 'shake' : ''}`}
              >
                <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs bg-cobalt-pale text-cobalt-deep flex-shrink-0">{String.fromCharCode(65 + oi)}</span>
                <OptionBody opt={opt} letter={String.fromCharCode(65 + oi)} />
                {selected !== null && isCorrect && <span className="text-mint font-bold pop-now" aria-hidden="true">✓</span>}
                {selected !== null && isSel && !isCorrect && <span className="text-rose font-bold" aria-hidden="true">✗</span>}
              </button>
            )
          })}
        </div>
        {selected !== null && (
          <div className="feedback-in mt-5 bg-paper-2 rounded-lg px-5 py-4 text-[13.5px] text-graphite/70">
            <strong className="text-graphite">{selected === q.correctIndex ? 'Correct. ' : 'Not quite. '}</strong>
            {q.explanation}
          </div>
        )}
        {selected !== null && (
          <button onClick={next} className="press mt-5 w-full bg-flame text-white py-3.5 rounded font-medium text-sm">
            {i + 1 < questions.length ? 'Next question' : 'Finish challenge'}
          </button>
        )}
      </div>
    </div>
  )
}
