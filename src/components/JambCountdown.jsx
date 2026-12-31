import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

// JAMB announced the 2027 UTME for 15 to 25 March 2027 (registration closes 17 January, optional mock 20 February).
// Candidates are scheduled across those days, so the clock counts down to the first morning, 8:00 Lagos time.
export const UTME_START = new Date('2027-03-15T08:00:00+01:00').getTime()
export const UTME_END = new Date('2027-03-25T23:59:59+01:00').getTime()

export function splitTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 }
}

function Box({ value, label, testid }) {
  return (
    <div className="flex-1 min-w-0 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm py-3 text-center">
      <div className="font-display text-[30px] sm:text-[40px] font-extrabold leading-none tabular-nums" data-testid={testid}>{String(value).padStart(2, '0')}</div>
      <div className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-wide text-white/60 mt-1.5">{label}</div>
    </div>
  )
}

export default function JambCountdown({ now: fixedNow }) {
  const [now, setNow] = useState(() => fixedNow ?? Date.now())
  useEffect(() => {
    if (fixedNow != null) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [fixedNow])

  if (now > UTME_END) {
    return (
      <section className="night-glow text-white rounded-3xl p-6 mb-5 shadow-pop" data-testid="jamb-countdown-done">
        <div className="font-display text-xl font-bold mb-1">UTME 2027 is over. Well done for showing up.</div>
        <p className="text-white/75 text-sm mb-4">Next stop is your school's Post-UTME. Keep the momentum going.</p>
        <Link to="/postutme" className="press inline-block bg-zest text-night font-bold rounded-full px-5 py-2.5 text-sm">Go to Post-UTME</Link>
      </section>
    )
  }
  const started = now >= UTME_START
  const t = splitTime(UTME_START - now)
  return (
    <section className="night-glow text-white rounded-3xl p-5 sm:p-6 mb-5 shadow-pop" data-testid="jamb-countdown" aria-label="Countdown to the 2027 UTME">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="font-display text-[17px] sm:text-xl font-bold leading-tight">{started ? 'The 2027 UTME is on now' : 'UTME 2027 begins in'}</div>
        <span className="chip bg-zest text-night shrink-0">15 March 2027</span>
      </div>
      {!started && (
        <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
          <Box value={t.days} label="Days" testid="cd-days" />
          <Box value={t.hours} label="Hours" testid="cd-hours" />
          <Box value={t.minutes} label="Minutes" testid="cd-minutes" />
          <Box value={t.seconds} label="Seconds" testid="cd-seconds" />
        </div>
      )}
      <p className="text-[12px] text-white/60 mt-3 leading-snug">
        The exam runs 15 to 25 March 2027. Your own day and time are on your JAMB slip, so check it. Dates can change.
      </p>
    </section>
  )
}
