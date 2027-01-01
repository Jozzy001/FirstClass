import React from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { getCourse } from '../data/courseData.js'
import { jambSubject, subjectLook, isPostUtmeCode } from '../data/jambSubjects.js'
import { getCourseProgress } from '../lib/progress.js'
import { topicHasLesson } from '../lib/lessons.js'
import { hasDrill } from '../lib/practiceGen.js'

// One JAMB subject: its topics, with a lesson where one is written and past questions for every topic.
export default function JambSubject() {
  const { code } = useParams()
  const subject = jambSubject(code)
  const pu = isPostUtmeCode(code)
  const course = subject ? getCourse(code) : null
  if (!subject || !course) return <Navigate to={pu ? '/postutme' : '/jamb'} replace />
  const progress = getCourseProgress(course)
  const total = course.topics.reduce((n, t) => n + t.questionCount, 0)
  const lessons = course.topics.filter((t) => topicHasLesson(code, t.id)).length

  const look = subjectLook(code)
  const doneCount = course.topics.filter((t) => progress.topics[t.id]?.state === 'done').length
  const pct = lessons ? Math.round((doneCount / Math.max(1, lessons)) * 100) : 0

  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-7 py-6 sm:py-10">
      <Link to={pu ? '/postutme' : '/jamb'} className="text-sm font-semibold text-cobalt inline-block mb-4">← All subjects</Link>
      <div className="rounded-3xl p-6 sm:p-8 text-white mb-6 relative overflow-hidden shadow-pop" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }}>
        <div className="absolute -right-4 -bottom-6 text-[130px] leading-none opacity-25 select-none" aria-hidden="true">{look.icon}</div>
        <h1 className="font-display text-[30px] sm:text-[38px] font-extrabold leading-[1.05] mb-2 relative" data-testid="subject-title">{subject.name}</h1>
        <div className="flex flex-wrap gap-2 mb-4 relative">
          <span className="chip bg-white/25 text-white">{course.topics.length} topics</span>
          <span className="chip bg-white/25 text-white">{total.toLocaleString()} past questions</span>
          {lessons > 0 && <span className="chip bg-white text-night">{lessons} written lessons</span>}
        </div>
        <p className="text-white/90 text-[14px] mb-4 max-w-[460px] relative">{lessons > 0 ? 'Read the lesson, then practise.' : 'Practise by topic and read the explanation after every answer.'}</p>
        {lessons > 0 && (
          <div className="mb-5 max-w-[360px] relative">
            <div className="flex justify-between text-[12px] font-bold mb-1.5"><span>Your lessons</span><span>{doneCount} of {lessons} done</span></div>
            <div className="h-2.5 rounded-full bg-black/25 overflow-hidden"><div className="h-full rounded-full bg-zest" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        {!pu && (
          <Link to={`/jamb/mock?subject=${code}`} className="press inline-block !bg-none !bg-white !text-night px-5 py-3 rounded-full font-extrabold text-sm relative !shadow-none" data-testid="subject-mock">Take a {subject.name} mock</Link>
        )}
      </div>
      <section data-testid={`jamb-${code}`}>
        <div className="space-y-3">
          {course.topics.map((t) => {
            const st = progress.topics[t.id]
            const lesson = topicHasLesson(code, t.id)
            const status = !lesson ? null : st.state === 'done' ? 'Lesson complete' : st.state === 'partial' ? `Lesson ${st.done}/${st.total} parts` : 'Lesson ready'
            return (
              <div key={t.id} className="bg-white border-2 border-line rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" data-testid={`jamb-topic-${t.id}`}>
                <div>
                  <div className="font-display text-[17px] font-bold">{t.title}</div>
                  <div className="text-[12.5px] text-graphite/50 mt-1">
                    {status && <span className={st.state === 'done' ? 'text-mint font-bold' : ''}>{status} · </span>}
                    {t.questionCount} past question{t.questionCount === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {lesson && <Link to={`/course/${code}/read/${t.id}`} className="press bg-cobalt text-white px-5 py-2.5 rounded-full text-sm">Read lesson</Link>}
                  {pu && hasDrill(code, t.id) && <Link to={`/postutme/drill/${code}/${t.id}`} data-testid={`drill-${t.id}`} className="press bg-cobalt text-white px-5 py-2.5 rounded-full font-bold text-sm">New questions</Link>}
                  <Link to={`/course/${code}/practice/${t.id}`} className={`press px-5 py-2.5 rounded-full font-bold text-sm ${lesson || (pu && hasDrill(code, t.id)) ? 'border-2 border-cobalt/30 text-cobalt-deep bg-cobalt-pale' : 'bg-cobalt text-white'}`}>{pu && hasDrill(code, t.id) ? 'Past questions' : 'Practise'}</Link>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
