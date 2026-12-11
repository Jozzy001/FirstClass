import React from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { daysUntil, formatExamDate } from '../lib/appConfig.js'

// How the time left is described. The number is the exact count; the line under it is a gentle nudge.
function nudge(days) {
  if (days === 0) return 'Today is the day. Stay calm, read your question twice, and trust your preparation.'
  if (days === 1) return 'Tomorrow. Revise your weak topics lightly, pack what you need, and sleep early.'
  if (days <= 7) return 'This is the final week. Go back to your weak topics and take a timed test.'
  if (days <= 21) return 'Three weeks or less. Finish every topic once, then spend the rest on practice and timed tests.'
  if (days <= 60) {
    const weeks = Math.round(days / 7)
    return `About ${weeks} weeks. One topic a day adds up fast, so start today.`
  }
  return 'You have time. A little every day beats a last-minute rush.'
}

/** The exam countdown on the student dashboard. The date and name are set by the admin; hidden when none is set or it has passed. */
export default function ExamCountdown() {
  const { appConfig } = useAuth()
  const days = daysUntil(appConfig.examDate)
  if (days === null || days < 0) return null

  return (
    <section className="bg-white border border-line rounded-xl p-5 mb-6 flex items-center gap-5" data-testid="exam-countdown" aria-label="Exam countdown">
      <div className="shrink-0 text-center bg-cobalt-pale rounded-lg px-4 py-3 min-w-[84px]">
        <div className="font-display text-4xl font-bold text-cobalt-deep leading-none" data-testid="exam-days">{days}</div>
        <div className="text-[11px] font-medium text-cobalt-deep/80 mt-1">{days === 1 ? 'day to go' : 'days to go'}</div>
      </div>
      <div className="min-w-0">
        <div className="font-display text-[15px] font-semibold leading-snug">
          {days === 0 ? `${appConfig.examLabel} start today` : `${appConfig.examLabel} start ${formatExamDate(appConfig.examDate)}`}
        </div>
        <p className="text-[13px] text-graphite/70 mt-1">{nudge(days)}</p>
        <p className="text-[11px] text-graphite/45 mt-1.5">Dates can change. Check your department's timetable for your own papers.</p>
      </div>
    </section>
  )
}
