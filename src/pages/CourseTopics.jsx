import React from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { hasFullAccess, topicLocked } from '../data/plans.js'
import { getCourse, displayCode, isJambCourse } from '../data/courseData.js'
import { getCourseScores } from '../lib/store.js'
import { scoreToGrade } from '../lib/grading.js'
import { getCourseProgress } from '../lib/progress.js'
import { topicState } from '../lib/campusState.js'
import { TOPIC_PASS_PCT } from '../lib/campus.js'

export default function CourseTopics() {
  const { code } = useParams()
  const { profile, isAdmin, appConfig } = useAuth()
  if (isJambCourse(code)) return <Navigate to={`/jamb/subject/${code}`} replace />
  const full = hasFullAccess(profile, isAdmin)
  const course = getCourse(code)
  const last = getCourseScores()[code]?.best
  const progress = course ? getCourseProgress(course) : null
  const tstates = course ? Object.fromEntries(course.topics.map((t) => [t.id, topicState(course.code, t, progress.topics[t.id])])) : {}
  const topicsPassed = course ? course.topics.filter((t) => tstates[t.id].passed).length : 0
  const examOpen = !!course && topicsPassed >= course.topics.length

  if (!course) {
    return (
      <div className="max-w-[720px] mx-auto px-7 py-16 text-center">
        <p className="text-graphite/60">This course isn't loaded yet.</p>
        <Link to="/" className="text-cobalt font-medium">← Back home</Link>
      </div>
    )
  }

  return (
    <div className="max-w-[860px] mx-auto px-7 py-14">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">
        {course.faculty}{typeof course.creditUnits === 'number' ? ` · ${course.creditUnits} units` : ''}
      </div>
      <h1 className="font-display text-3xl font-semibold mb-2">{displayCode(course.code)}</h1>
      <p className="text-graphite/60 mb-10">{course.title}</p>

      <div className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-4" data-testid="course-progress">
        <div className="flex justify-between items-baseline mb-2.5">
          <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide">Your progress</div>
          <div className="font-display text-lg font-bold">{progress.pct}%</div>
        </div>
        <div className="h-2.5 bg-paper-2 rounded-full overflow-hidden">
          <div className="h-full bg-cobalt rounded-full bar-grow" style={{ width: `${progress.pct}%` }} />
        </div>
        <div className="text-xs text-graphite/55 mt-2">
          {topicsPassed} of {progress.total} topics passed
        </div>
      </div>

      <div className="bg-graphite text-white rounded-2xl p-5 sm:p-6 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] text-white/60 uppercase tracking-wide mb-1">Course exam</div>
          <div className="font-display text-lg font-semibold">
            {last ? `Best: ${last.score}/100 · Grade ${scoreToGrade(last.score).letter}` : 'Scored out of 100 · counts toward your CGPA'}
          </div>
          {!examOpen && <div className="text-sm text-white/65 mt-1" data-testid="exam-locked-note">Pass every topic test to open the exam ({topicsPassed} of {course.topics.length} done).</div>}
        </div>
        {!examOpen ? (
          <span className="bg-white/10 text-white/70 px-5 py-3 rounded font-medium text-sm" data-testid="exam-locked">🔒 Exam locked</span>
        ) : full ? (
          <Link to={`/course/${course.code}/test`} className="press bg-flame text-white px-5 py-3 rounded font-medium text-sm">
            {last ? 'Retake exam' : 'Write the exam'}
          </Link>
        ) : (
          <Link to={`/unlock?course=${encodeURIComponent(course.code)}&why=test`} className="press bg-flame text-white px-5 py-3 rounded font-medium text-sm" data-testid="test-locked">
            🔒 Unlock the test
          </Link>
        )}
      </div>

      <div className="mb-5 flex items-center justify-between gap-3 bg-white border border-line rounded-lg px-4 py-3" data-testid="challenge-entry">
        <span className="text-sm text-graphite/70">Studying with a friend? Send them a 10-question quiz on {displayCode(course.code)}.</span>
        <Link to={`/challenge/${encodeURIComponent(course.code)}`} className="press text-sm font-medium text-cobalt whitespace-nowrap">Challenge a friend</Link>
      </div>

      <div className="space-y-3">
        {course.topics.map((topic, i) => (
          <div
            key={topic.id}
            className="bg-white border border-line rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 lift"
          >
            <div>
              <div className="font-mono text-xs text-cobalt-deep mb-1 flex items-center gap-2">
                Topic {i + 1}
                {!topic.isFree && !appConfig.freeMode && (
                  <span className="bg-flame-pale text-flame px-1.5 py-0.5 rounded text-[11px] uppercase" data-testid={topicLocked(topic, profile, isAdmin) ? `locked-${topic.id}` : undefined}>
                    {topicLocked(topic, profile, isAdmin) ? '🔒 Locked' : 'Premium'}
                  </span>
                )}
              </div>
              <div className="font-display text-[17px] font-semibold">{topic.title}</div>
              <div className="text-[12.5px] text-graphite/50 mt-1">
                {(() => {
                  const st = progress.topics[topic.id]
                  const status = !st.lesson ? null : st.state === 'done' ? 'Lesson complete' : st.state === 'partial' ? `Lesson ${st.done}/${st.total} parts` : 'Lesson not started'
                  return (
                    <>
                      {status && <span className={st.state === 'done' ? 'text-mint font-medium' : ''}>{status} · </span>}
                      {topic.questionCount > 0 ? (
                        <span className={tstates[topic.id].testPassed ? 'text-mint font-medium' : ''}>
                          {tstates[topic.id].testPassed ? `Topic test passed (${tstates[topic.id].best}%)` : tstates[topic.id].best !== null ? `Topic test: best ${tstates[topic.id].best}%, need ${TOPIC_PASS_PCT}%` : `Topic test: ${topic.questionCount} question${topic.questionCount === 1 ? '' : 's'}`}
                        </span>
                      ) : 'No topic test yet'}
                    </>
                  )
                })()}
              </div>
            </div>
            {topicLocked(topic, profile, isAdmin) ? (
              <div className="sm:flex-shrink-0">
                <Link to={`/unlock?course=${encodeURIComponent(course.code)}`} className="press block text-center bg-flame text-white px-5 py-2.5 rounded text-sm font-medium" data-testid={`unlock-${topic.id}`}>
                  Unlock
                </Link>
              </div>
            ) : (
            <div className="flex gap-2 sm:flex-shrink-0 [&>a]:flex-1 sm:[&>a]:flex-none [&>a]:text-center">
              <Link
                to={`/course/${course.code}/read/${topic.id}`}
                className="press border border-line px-4 py-2.5 rounded text-sm font-medium hover:border-cobalt"
              >
                {progress.topics[topic.id].lesson ? (progress.topics[topic.id].state === 'new' ? 'Learn' : 'Lesson') : 'Read'}
              </Link>
              <Link
                to={`/course/${course.code}/practice/${topic.id}`}
                className="press bg-cobalt text-white px-4 py-2.5 rounded text-sm font-medium"
              >
                Topic test
              </Link>
            </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
