import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLessonAnswers, markStudied, recordExercise } from '../lib/store.js'
import Confetti from './Confetti.jsx'
import TopicBanner from './TopicBanner.jsx'
import ListenBar from './ListenBar.jsx'
import { QuestionBox, SolutionBox } from './QA.jsx'

// **bold** inside lesson text
function Rich({ text }) {
  const parts = String(text).split('**')
  return parts.map((p, i) => (i % 2 ? <strong key={i} className="font-semibold">{p}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))
}

/**
 * Table rows in a lesson body are written two ways:
 *  - "| a | b |" (leading and trailing bars), or
 *  - "a | b | c" (plain cells split by " | "; the header row is wrapped in **bold**).
 * Consecutive rows of the same kind form one table.
 */
const stripBold = (c) => c.replace(/^\*\*/, '').replace(/\*\*$/, '').trim()
function rowCells(line) {
  if (/^\|\s.*\|$/.test(line)) return line.slice(1, -1).split('|').map((c) => c.trim())
  if (line.length < 420 && line.includes(' | ')) {
    const cells = line.split(' | ').map((c) => c.trim())
    if (cells.length >= 2 && cells.every((c) => c.length > 0)) return cells
  }
  return null
}
function groupBody(body) {
  const out = []
  for (const line of body) {
    const cells = rowCells(line)
    if (cells) {
      const last = out[out.length - 1]
      if (last?.table) last.table.push(cells)
      else out.push({ table: [cells], boldHead: /^\*\*/.test(line) && !/^\|/.test(line) })
    } else out.push({ text: line })
  }
  // a one-line "table" is just text with a bar in it
  return out.map((b) => (b.table && b.table.length < 2 ? { text: b.table[0].join(' | ') } : b))
}

// What the audio reads for one part: the title, each paragraph, tables row by row, the key points and the worked example.
function speakUnits(section, lesson, idx, sectionCount) {
  const units = []
  const plain = (c) => String(c).replace(/\*\*/g, '')
  if (idx === 0 && lesson.intro) units.push({ id: 'intro', text: lesson.intro, pause: 600 })
  units.push({ id: 'title', text: section.title, kind: 'heading' })
  groupBody(section.body).forEach((b, i) => {
    if (b.table) {
      const head = b.table[0].map((c) => plain(stripBold(c)))
      const rows = b.table.slice(1).map((row) => row.map((c, j) => `${head[j] || ''}: ${plain(c)}`).join('. '))
      units.push({ id: `b${i}`, text: `Here is a table. ${rows.join('. ')}` })
    } else units.push({ id: `b${i}`, text: b.text })
  })
  if (section.keyPoints?.length) units.push({ id: 'kp', kind: 'points', text: `Remember. ${section.keyPoints.map(plain).join('. ')}` })
  if (section.example) {
    const e = section.example
    units.push({ id: 'ex', kind: 'example', text: `Worked example. Question. ${e.problem}. Solution. ${e.steps.map((st, i) => `Step ${i + 1}. ${st}`).join('. ')}. The answer is ${e.answer}.` })
  }
  if (section.exercises?.length) {
    const more = idx < sectionCount - 1
    units.push({ id: 'exercises', kind: 'closing', text: `That is the end of this part. Now answer the ${section.exercises.length === 1 ? 'question' : section.exercises.length + ' questions'} below to test yourself${more ? ' and unlock the next part' : ''}.` })
  }
  return units
}

const LETTERS = 'ABCDE'

export default function LessonReader({ course, topic, lesson, prevTopic, nextTopic }) {
  const key = (s) => `${course.code}::${topic.id}::${s.id}`
  const [answers, setAnswers] = useState(() => getLessonAnswers())
  const isDone = (s, a = answers) => s.exercises.every((_, i) => (a[key(s)] || {})[i])

  const sections = lesson.sections
  const firstOpen = useMemo(() => {
    const i = sections.findIndex((s) => !isDone(s))
    return i === -1 ? 0 : i
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [idx, setIdx] = useState(firstOpen)
  const [dir, setDir] = useState('next')
  const [fresh, setFresh] = useState(null) // the exercise just answered, so only it animates
  const [burst, setBurst] = useState(false)
  const wasComplete = useMemo(() => sections.every((s) => isDone(s)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const goTo = (n) => { setDir(n > idx ? 'next' : 'prev'); setIdx(n) }
  const [hints, setHints] = useState({})
  const section = sections[idx]
  const units = useMemo(() => speakUnits(section, lesson, idx, sections.length), [section, lesson, idx, sections.length])
  const done = isDone(section)
  const allDone = sections.every((s) => isDone(s))
  const rec = answers[key(section)] || {}
  const answeredCount = section.exercises.filter((_, i) => rec[i]).length

  useEffect(() => {
    markStudied(course.code, topic.id)
  }, [course.code, topic.id])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [idx])

  function choose(exIndex, choice) {
    if (rec[exIndex]) return
    const ok = choice === section.exercises[exIndex].correctIndex
    recordExercise(course.code, topic.id, section.id, exIndex, choice, ok)
    const next = getLessonAnswers()
    setAnswers(next)
    setFresh(`${section.id}-${exIndex}`)
    if (!wasComplete && sections.every((s) => s.exercises.every((_, i) => (next[key(s)] || {})[i]))) setBurst(true)
  }

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-7 py-8">
      <div className="flex justify-between items-center text-xs text-graphite/50 mb-4">
        <Link to={`/course/${course.code}`} className="font-mono text-cobalt-deep py-2.5 pr-3">← {course.code}</Link>
        <span>{topic.title}</span>
      </div>

      {/* progress dots */}
      <div className="flex gap-1.5 mb-6" data-testid="lesson-dots">
        {sections.map((s, i) => {
          const reachable = i === 0 || sections.slice(0, i).every((x) => isDone(x))
          return (
            <button
              key={s.id}
              disabled={!reachable}
              onClick={() => goTo(i)}
              aria-label={`Part ${i + 1}: ${s.title}`}
              className={`h-2 flex-1 rounded-sm transition-colors duration-500 ${isDone(s) ? 'bg-mint' : i === idx ? 'bg-cobalt' : 'bg-paper-2'} ${reachable ? '' : 'opacity-60'}`}
            />
          )
        })}
      </div>

      <div className="bg-white border border-line rounded-2xl overflow-hidden">
        <div className="bg-graphite text-white px-5 sm:px-8 py-3.5 text-[13px] flex justify-between">
          <span className="font-mono">Part {idx + 1} of {sections.length}</span>
          <span className="text-white/60">{done ? 'Completed' : `${answeredCount}/${section.exercises.length} exercises`}</span>
        </div>

        <div key={idx} className={`px-5 sm:px-10 py-8 sm:py-10 ${dir === 'next' ? 'slide-next' : 'slide-prev'}`}>
          {idx === 0 && lesson.intro && (
            <p data-speak="intro" className="speak text-[14.5px] text-graphite/60 italic mb-6 leading-relaxed"><Rich text={lesson.intro} /></p>
          )}
          <h1 data-speak="title" className="speak font-display text-xl sm:text-2xl font-semibold mb-5 -tracking-wide">{section.title}</h1>

          <ListenBar units={units} resetKey={section.id} />

          <TopicBanner code={course.code} title={section.title} figure={section.figure} index={idx} />

          {groupBody(section.body).map((b, i) =>
            b.table ? (
              <div key={i} data-speak={`b${i}`} className="speak overflow-x-auto mb-5 rounded-lg border border-line" data-testid="lesson-table">
                <table className="w-full text-[12px] sm:text-[13.5px] leading-snug">
                  <thead>
                    <tr className="bg-paper-2 text-left">
                      {b.table[0].map((c, j) => <th key={j} className="px-2 sm:px-2.5 py-2 font-bold text-left"><Rich text={stripBold(c)} /></th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {b.table.slice(1).map((row, r) => (
                      <tr key={r} className="border-t border-line align-top">
                        {row.map((c, j) => <td key={j} className={`px-2 sm:px-2.5 py-2 break-words ${j === 0 ? 'font-medium' : ''}`}><Rich text={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p key={i} data-speak={`b${i}`} className="speak text-[15.5px] leading-[1.75] text-graphite mb-4"><Rich text={b.text} /></p>
            )
          )}

          {section.keyPoints?.length > 0 && (
            <div data-speak="kp" className="speak bg-cobalt-pale border border-cobalt/15 rounded-lg px-5 py-4 my-6">
              <div className="font-mono text-[11px] text-cobalt-deep uppercase tracking-wide mb-2">Remember</div>
              <ul className="space-y-1.5">
                {section.keyPoints.map((k, i) => (
                  <li key={i} className="text-[14.5px] leading-relaxed flex gap-2"><span className="text-cobalt">•</span><span><Rich text={k} /></span></li>
                ))}
              </ul>
            </div>
          )}

          {section.example && (
            <div data-speak="ex" className="speak my-6" data-testid="worked-example">
              <div className="font-mono text-[11px] text-flame uppercase tracking-wide mb-2">Worked example</div>
              <QuestionBox label="Question"><Rich text={section.example.problem} /></QuestionBox>
              <SolutionBox answer={section.example.answer} testId="example-solution">
                <ol className="space-y-2">
                  {section.example.steps.map((st, i) => (
                    <li key={i} className="step-in text-[14.5px] leading-relaxed flex gap-2.5" style={{ '--i': i }}>
                      <span className="font-mono text-xs text-graphite/40 mt-0.5 shrink-0 w-4 text-right">{i + 1}.</span>
                      <span><Rich text={st} /></span>
                    </li>
                  ))}
                </ol>
              </SolutionBox>
            </div>
          )}

          {/* exercises */}
          <div data-speak="exercises" className="speak mt-8 pt-6 border-t border-line" data-testid="exercises">
            <div className="font-mono text-[11px] text-cobalt uppercase tracking-wide mb-1">Try it yourself</div>
            <p className="text-xs text-graphite/55 mb-5">Answer each one to unlock the next part. You will see the full solution after you answer.</p>

            {section.exercises.map((ex, ei) => {
              const r = rec[ei]
              return (
                <div key={ei} className="mb-7 last:mb-0" data-testid={`exercise-${ei}`}>
                  <QuestionBox n={ei + 1}><Rich text={ex.prompt} /></QuestionBox>
                  <div className="space-y-2">
                    {ex.options.map((o, oi) => {
                      let cls = 'border-line bg-white hover:border-cobalt/60'
                      if (r) {
                        if (oi === ex.correctIndex) cls = 'border-mint bg-mint-pale'
                        else if (oi === r.c) cls = 'border-rose bg-rose-pale'
                        else cls = 'border-line bg-white opacity-60'
                      }
                      return (
                        <button
                          key={oi}
                          disabled={!!r}
                          onClick={() => choose(ei, oi)}
                          className={`press w-full text-left border rounded-lg px-4 py-3.5 text-[14.5px] flex gap-3 transition-colors ${cls} ${fresh === `${section.id}-${ei}` && r && oi === r.c && !r.ok ? 'shake' : ''}`}
                        >
                          <span className="font-mono text-xs text-graphite/50 mt-0.5">{LETTERS[oi]}</span>
                          <span className="flex-1">{o}</span>
                          {r && oi === ex.correctIndex && <span className={`text-mint font-bold ${fresh === `${section.id}-${ei}` ? 'pop-now' : ''}`} aria-hidden="true">✓</span>}
                          {r && oi === r.c && !r.ok && <span className="text-rose font-bold" aria-hidden="true">✗</span>}
                        </button>
                      )
                    })}
                  </div>
                  {!r && ex.hint && (
                    <div className="mt-2.5">
                      {hints[`${section.id}-${ei}`] ? (
                        <p className="text-[13px] text-graphite/65 bg-flame-pale rounded px-3 py-2">Hint: <Rich text={ex.hint} /></p>
                      ) : (
                        <button onClick={() => setHints((h) => ({ ...h, [`${section.id}-${ei}`]: true }))} className="text-xs text-cobalt font-medium py-2.5">Show a hint</button>
                      )}
                    </div>
                  )}
                  {r && (
                    <SolutionBox ok={r.ok} answer={`${LETTERS[ex.correctIndex]}. ${ex.options[ex.correctIndex]}`}>
                      <p className="text-[14.5px] leading-relaxed"><Rich text={ex.explanation} /></p>
                    </SolutionBox>
                  )}
                </div>
              )
            })}
          </div>

          {/* navigation */}
          <div className="flex items-center justify-between gap-3 mt-10 pt-6 border-t border-line">
            <button
              onClick={() => goTo(Math.max(0, idx - 1))}
              disabled={idx === 0}
              className="press text-sm font-medium text-cobalt-deep disabled:opacity-30 py-2.5 pr-3"
            >
              ← Previous
            </button>
            {idx < sections.length - 1 ? (
              <button
                onClick={() => goTo(idx + 1)}
                disabled={!done}
                data-testid="next-part"
                className="press bg-cobalt text-white px-5 py-3 rounded font-medium text-sm disabled:opacity-40"
              >
                {done ? 'Next part →' : `Answer all ${section.exercises.length} to continue`}
              </button>
            ) : (
              <span className="text-xs text-graphite/50">{done ? 'Last part' : `Answer all ${section.exercises.length} to finish`}</span>
            )}
          </div>
        </div>
      </div>

      {burst && <Confetti onDone={() => setBurst(false)} />}
      {allDone && (
        <div className="feedback-in bg-graphite text-white rounded-2xl p-6 sm:p-8 mt-6" data-testid="topic-complete">
          <div className="font-mono text-[11px] text-flame uppercase tracking-wide mb-2">Topic complete</div>
          <div className="font-display text-xl font-semibold mb-3">You finished {topic.title}</div>
          {topic.keyFormula && (
            <div className="bg-white/10 rounded-lg px-4 py-3 mb-5">
              <div className="text-[11px] font-mono text-white/50 uppercase mb-1">Key formula</div>
              <div className="font-mono text-base">{topic.keyFormula}</div>
            </div>
          )}
          <p className="text-sm text-white/70 mb-5">{topic.questionCount > 0 ? 'Now take the topic test. Pass it with 50% or more to finish this topic.' : 'This topic is finished.'}</p>
          <div className="flex gap-3 flex-wrap">
            {topic.questionCount > 0 && <Link to={`/course/${course.code}/practice/${topic.id}`} className="press bg-flame text-white px-5 py-3 rounded font-medium text-sm" data-testid="take-topic-test">Take the topic test</Link>}
            {nextTopic && (
              <Link to={`/course/${course.code}/read/${nextTopic.id}`} className="press border border-white/25 px-5 py-3 rounded font-medium text-sm">Next: {nextTopic.title} →</Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
