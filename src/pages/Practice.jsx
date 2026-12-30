import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getCourse, loadCourseQuestions } from '../data/courseData.js'
import { useLoaded } from '../lib/useLoaded.js'
import LoadingBlock from '../components/LoadingBlock.jsx'
import { recordTopicPractice } from '../lib/store.js'
import { useCountUp } from '../lib/useMotion.js'
import { TOPIC_PASS_PCT } from '../lib/campus.js'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'

export default function Practice() {
  const { code, topicId } = useParams()
  const meta = getCourse(code)
  const metaTopic = meta?.topics.find((t) => t.id === topicId)
  // this course's question bank is downloaded when practice opens (not with the first page load)
  const loaded = useLoaded(metaTopic ? () => loadCourseQuestions(code) : null, code)
  const course = loaded.data || null
  const topic = course?.topics.find((t) => t.id === topicId)

  const [qIndex, setQIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [finished, setFinished] = useState(false)
  const percentShown = useCountUp(finished && topic?.questions.length ? Math.round((correctCount / topic.questions.length) * 100) : 0, { duration: 1000 })

  if (!meta || !metaTopic) {
    return (
      <div className="max-w-[720px] mx-auto px-7 py-16 text-center">
        <p className="text-graphite/60">Topic not found.</p>
        <Link to="/" className="text-cobalt font-medium">← Back home</Link>
      </div>
    )
  }

  if (!course || !topic) return <LoadingBlock state={loaded} label="Loading questions" />

  if (topic.questions.length === 0) {
    return (
      <div className="max-w-[640px] mx-auto px-7 py-16 text-center">
        <p className="text-graphite/60 mb-4">No verified practice questions for this topic yet.</p>
        <Link to={`/course/${course.code}`} className="text-cobalt font-medium">← Back to {course.code}</Link>
      </div>
    )
  }

  const question = topic.questions[qIndex]

  function handleSelect(idx) {
    if (selected !== null) return
    setSelected(idx)
    if (idx === question.correctIndex) setCorrectCount((c) => c + 1)
  }

  function handleNext() {
    if (qIndex + 1 < topic.questions.length) {
      setQIndex((i) => i + 1)
      setSelected(null)
    } else {
      recordTopicPractice({
        courseCode: course.code,
        topicId: topic.id,
        topicTitle: topic.title,
        correct: correctCount,
        total: topic.questions.length
      })
      setFinished(true)
    }
  }

  if (finished) {
    const percent = Math.round((correctCount / topic.questions.length) * 100)
    const passed = percent >= TOPIC_PASS_PCT
    const topicIndex = meta.topics.findIndex((t) => t.id === topic.id)
    const nextTopic = topicIndex >= 0 && topicIndex < meta.topics.length - 1 ? meta.topics[topicIndex + 1] : null
    return (
      <div className="max-w-[560px] mx-auto px-7 py-20 text-center">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-4">
          {topic.title} · Topic test
        </div>
        <div className="font-display text-6xl font-bold mb-2 num">{percentShown}%</div>
        <p className="text-graphite/60 mb-3">
          {correctCount} of {topic.questions.length} correct
        </p>
        <p className={`font-medium mb-8 ${passed ? 'text-mint' : 'text-flame'}`} data-testid="topic-test-result">
          {passed ? 'Topic passed.' : `Not yet. You need ${TOPIC_PASS_PCT}% to pass this topic. Read the lesson again, then retake.`}
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          {passed && nextTopic && (
            <Link to={`/course/${course.code}/read/${nextTopic.id}`} className="bg-cobalt text-white px-5 py-2.5 rounded font-medium text-sm" data-testid="next-topic">
              Next: {nextTopic.title} →
            </Link>
          )}
          {!passed && (
            <Link to={`/course/${course.code}/read/${topic.id}`} className="border border-line px-5 py-2.5 rounded font-medium text-sm">
              Read the lesson
            </Link>
          )}
          <Link
            to={`/course/${course.code}`}
            className="border border-line px-5 py-2.5 rounded font-medium text-sm"
          >
            Back to {course.code}
          </Link>
          <button
            onClick={() => { setQIndex(0); setSelected(null); setCorrectCount(0); setFinished(false) }}
            className={`${passed ? 'border border-line' : 'bg-cobalt text-white'} px-5 py-2.5 rounded font-medium text-sm`}
          >
            Retake
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[640px] mx-auto px-7 py-14">
      <div className="flex justify-between items-center text-xs text-graphite/50 mb-6">
        <span className="font-mono">{course.code} · {topic.title}</span>
        <span>Question {qIndex + 1} of {topic.questions.length}</span>
      </div>

      <div className="bg-white border border-line rounded-2xl p-8">
        <QuestionPassage question={question} />
        <div className="font-display text-lg font-semibold mb-6 leading-relaxed whitespace-pre-wrap">
          {question.prompt}
        </div>
        <QuestionImage question={question} />

        <div className="space-y-2.5">
          {question.options.map((opt, i) => {
            const isCorrect = i === question.correctIndex
            const isSelected = i === selected
            let cls = 'border-line hover:border-cobalt'
            if (selected !== null && isCorrect) cls = 'border-mint bg-mint-pale'
            else if (selected !== null && isSelected) cls = 'border-rose bg-rose-pale'

            return (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3.5 text-left text-sm transition-colors min-h-[48px] ${cls} ${selected !== null && isSelected && !isCorrect ? 'shake' : ''}`}
              >
                <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs bg-cobalt-pale text-cobalt-deep flex-shrink-0">
                  {String.fromCharCode(65 + i)}
                </span>
                <OptionBody opt={opt} letter={String.fromCharCode(65 + i)} />
                {selected !== null && isCorrect && <span className="text-mint font-bold pop-now" aria-hidden="true">✓</span>}
                {selected !== null && isSelected && !isCorrect && <span className="text-rose font-bold" aria-hidden="true">✗</span>}
              </button>
            )
          })}
        </div>

        {selected !== null && (
          <div className="feedback-in mt-5 bg-paper-2 rounded-lg px-5 py-4 text-[13.5px] text-graphite/70">
            <strong className="text-graphite">
              {selected === question.correctIndex ? 'Correct. ' : 'Not quite. '}
            </strong>
            {question.explanation}
          </div>
        )}

        {selected !== null && (
          <button
            onClick={handleNext}
            className="press mt-5 w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm"
          >
            {qIndex + 1 < topic.questions.length ? 'Next question' : 'See results'}
          </button>
        )}
      </div>
    </div>
  )
}
