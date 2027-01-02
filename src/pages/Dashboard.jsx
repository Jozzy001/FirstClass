import ExamCountdown from '../components/ExamCountdown.jsx'
import { CgpaReminder, StudyPlanCard, PromotionCard, ToolsCard } from '../components/CampusCards.jsx'
import InstallCard from '../components/InstallCard.jsx'
import { effectiveLevel } from '../lib/campus.js'
import PromoterInvite from '../components/PromoterInvite.jsx'
import ReferralNote from '../components/ReferralNote.jsx'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { hasFullAccess, topicLocked } from '../data/plans.js'
import { getCourse, displayCode } from '../data/courseData.js'
import { programmeEntry } from '../data/programmes.js'
import { getCourseProgress } from '../lib/progress.js'
import { topicHasLesson } from '../lib/lessons.js'
import { reducedMotion, useCountUp } from '../lib/useMotion.js'
import Confetti from '../components/Confetti.jsx'
import { getGameState, takeNewBadges } from '../lib/gamify.js'
import { getDaily } from '../lib/store.js'
import { getMotionChoice, setMotionChoice, systemPrefersReduced } from '../lib/motionPref.js'
import { calculateGPA, classify, findWeakTopics, overallAccuracy, scoreToGrade } from '../lib/grading.js'
import {
  computeStreak,
  dayKey,
  getActivity,
  getCourseScores,
  getTopicStats,
  loadDraft
} from '../lib/store.js'

const DAILY_GOAL = 20 // questions per day

const TIPS = [
  { title: 'Test yourself before you read', body: 'Try a few practice questions on a topic first. Getting some wrong makes the notes stick far better when you read them afterwards.' },
  { title: 'Study in 25-minute blocks', body: 'Focus fully for 25 minutes, rest for 5, and repeat. Use the focus timer on this page and put your phone face down.' },
  { title: 'Revise weak topics first', body: 'Start each session with the topics below 60%. Fixing a weak topic raises your score faster than polishing a strong one.' },
  { title: 'Space your revision', body: 'Come back to a topic after 1 day, 3 days and 7 days. Short repeated reviews beat one long cram the night before.' },
  { title: 'Explain it out loud', body: 'After reading a topic, close the notes and explain it in your own words. Where you get stuck is where to read again.' },
  { title: 'Learn the key formula', body: 'Every topic ends with a key formula or key fact. Copy those onto one page per course and read it every morning.' },
  { title: 'Practise under exam conditions', body: 'Take the timed course test with no notes and no phone. The 45-minute limit trains you to pace yourself.' },
  { title: 'Sleep before the exam', body: 'A full night of sleep helps memory more than another late hour of reading. Stop revising at a sensible time.' }
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const DEPT_KEY = 'fc_dept_prompt_dismissed'
function DepartmentPrompt({ profile }) {
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(DEPT_KEY) === '1' } catch { return false }
  })
  if (hidden || !profile || profile.department) return null
  function dismiss() {
    try { localStorage.setItem(DEPT_KEY, '1') } catch { /* storage unavailable: it will show again next visit */ }
    setHidden(true)
  }
  return (
    <div className="bg-cobalt-pale border border-cobalt/15 rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2" data-testid="dept-prompt">
      <span className="text-sm flex-1 min-w-[200px]">Tell us your department. It's optional and never changes your courses.</span>
      <Link to="/account" className="press text-sm font-medium text-cobalt px-2 py-2" data-testid="dept-prompt-add">Add it</Link>
      <button onClick={dismiss} className="press text-sm text-graphite/55 px-2 py-2" aria-label="Hide this message">Not now</button>
    </div>
  )
}

export default function Dashboard() {
  const { user, profile, isAdmin } = useAuth()

  const data = useMemo(() => {
    const scores = getCourseScores()
    const topicStats = getTopicStats()
    const activity = getActivity()

    const statByTopic = {}
    for (const t of topicStats) statByTopic[`${t.courseCode}::${t.topicId}`] = t

    const myCodes = profile?.courses || []
    const courses = myCodes.map((code) => {
      const course = getCourse(code)
      const own = programmeEntry(profile?.programme, code) // this department's own title and units, if it has them
      if (!course) return { code, ready: false, title: own?.title }
      const topics = course.topics
      const progress = getCourseProgress(course)
      const next = progress.nextTopic
      const stats = topicStats.filter((t) => t.courseCode === code)
      return {
        code,
        ready: true,
        title: own?.title || course.title,
        creditUnits: own?.units ?? course.creditUnits,
        total: progress.total,
        covered: progress.done,
        pct: progress.pct,
        unit: 'topics',
        next,
        accuracy: overallAccuracy(stats),
        last: scores[code]?.best || null, // best attempt counts
        best: scores[code]?.best || null,
        draft: !!loadDraft(code)
      }
    })

    const tested = courses
      .filter((c) => c.ready && c.last)
      .map((c) => ({ courseCode: c.code, creditUnits: c.creditUnits, score: c.last.score }))
    const gpa = calculateGPA(tested)

    const mine = new Set(myCodes)
    const weak = findWeakTopics(topicStats.filter((t) => mine.has(t.courseCode) && getCourse(t.courseCode)))
      .slice(0, 4)
      .map((w) => ({ ...w, courseTitle: getCourse(w.courseCode).title }))

    const today = dayKey(new Date())
    const answeredToday = activity.answeredByDay[today] || 0
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      return { key: dayKey(d), label: d.toLocaleDateString('en-GB', { weekday: 'narrow' }), isToday: i === 6, active: activity.days.has(dayKey(d)) }
    })

    let resume = null
    if (activity.last && mine.has(activity.last.courseCode)) {
      const c = getCourse(activity.last.courseCode)
      const t = c?.topics.find((x) => x.id === activity.last.topicId)
      if (c && t) resume = { courseCode: c.code, topicId: t.id, topicTitle: t.title, kind: activity.last.kind, hasLesson: topicHasLesson(c.code, t.id) }
    }

    return {
      courses,
      tested,
      gpa,
      cls: classify(gpa.gpa),
      weak,
      answeredToday,
      week,
      streak: computeStreak(activity.days),
      resume,
      draftCourse: courses.find((c) => c.draft)?.code || null,
      hasAnyActivity: activity.days.size > 0
    }
  }, [profile])

  const game = useMemo(() => getGameState(), [profile])
  const dailyDone = !!getDaily()[dayKey(new Date())]
  const [newBadges, setNewBadges] = useState([])
  useEffect(() => {
    setNewBadges(takeNewBadges(user?.uid, game.badges))
  }, [user?.uid, game])
  const xpShown = useCountUp(game.xp, { delay: 300 })

  const { courses, tested, gpa, cls, weak, answeredToday, week, streak, resume, draftCourse } = data
  const name = profile?.username || 'Student'
  const gpaShown = useCountUp(gpa.gpa, { decimals: 2, duration: 1100, delay: 150 })
  const answeredShown = useCountUp(answeredToday, { delay: 250 })
  const streakShown = useCountUp(streak, { delay: 350, duration: 700 })
  const tip = TIPS[Math.floor(Date.now() / 86400000) % TIPS.length]
  const goalPct = Math.min(100, Math.round((answeredToday / DAILY_GOAL) * 100))
  const dateLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  // The single best next action for this student right now.
  const readyCourses = courses.filter((c) => c.ready)
  let focus
  if (draftCourse) {
    focus = { label: 'Test in progress', title: `Finish your ${draftCourse} test`, to: `/course/${draftCourse}/test`, cta: 'Resume test' }
  } else if (resume) {
    focus = {
      label: 'Pick up where you left off',
      title: resume.topicTitle,
      sub: displayCode(resume.courseCode),
      to: `/course/${resume.courseCode}/${resume.kind === 'read' && !resume.hasLesson ? 'practice' : 'read'}/${resume.topicId}`,
      cta: resume.hasLesson ? 'Continue lesson' : resume.kind === 'read' ? 'Practise it' : 'Read the notes'
    }
  } else if (readyCourses[0]) {
    const c = readyCourses[0]
    focus = {
      label: 'Start here',
      title: c.next ? c.next.title : c.title,
      sub: c.code,
      to: c.next && !topicLocked(c.next, profile, isAdmin) ? `/course/${c.code}/read/${c.next.id}` : `/course/${c.code}`,
      cta: c.next && topicLocked(c.next, profile, isAdmin) ? 'See your topics' : 'Start reading'
    }
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-7 py-8 sm:py-12">
      {/* Greeting */}
      <div className="mb-7 rise" style={{ '--i': 0 }}>
        <div className="flex flex-wrap items-center gap-2 mb-3" data-testid="date-chip">
          <span className="inline-flex items-center gap-2 rounded-full bg-cobalt text-white text-[13px] font-semibold px-3.5 py-1.5 shadow-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="3" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>
            {dateLabel}
          </span>
          {streak > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-flame-pale text-flame text-[13px] font-semibold px-3 py-1.5">
              <span aria-hidden="true">🔥</span>{streak}-day streak
            </span>
          )}
        </div>
        <h1 className="font-display text-[30px] sm:text-4xl font-extrabold">
          {greeting()}, {name} <span className="inline-block float" aria-hidden="true">👋</span>
        </h1>
        {profile?.faculty && <p className="text-graphite/60 text-sm mt-1.5" data-testid="level-line">{effectiveLevel(profile)} level · Faculty of {profile.faculty}</p>}
      </div>

      <MotionNotice />
      <ReferralNote />
      {/* Next best action */}
      {focus && (
        <section className="hero-glow text-white shadow-pop sheen rounded-3xl p-5 sm:p-7 mb-4 flex flex-wrap items-center justify-between gap-4 rise" style={{ '--i': 4 }} data-testid="focus-card">
          <div>
            <div className="font-mono text-[11px] text-zest uppercase tracking-wide mb-1.5">{focus.label}</div>
            <div className="font-display text-[22px] sm:text-2xl font-extrabold leading-tight">{focus.title}</div>
            {focus.sub && <div className="text-xs text-white/70 mt-1 font-mono">{focus.sub}</div>}
          </div>
          <Link to={focus.to} className="press !bg-none !bg-zest !text-night px-6 py-3.5 rounded-full font-extrabold text-sm !shadow-none w-full sm:w-auto text-center">
            {focus.cta}
          </Link>
        </section>
      )}

        <div className={`rounded-2xl p-4 sm:p-5 mb-4 flex items-center justify-between gap-4 rise ${dailyDone ? 'bg-mint-pale border border-mint/25' : 'bg-flame text-white'}`} style={{ '--i': 4 }} data-testid="daily-card">
          <div>
            <div className={`font-mono text-[11px] uppercase tracking-wide mb-1.5 ${dailyDone ? 'text-mint' : 'text-white/75'}`}>Daily challenge</div>
            <div className="font-display text-lg font-semibold">{dailyDone ? 'Done for today' : 'Five questions, bonus XP'}</div>
            <div className={`text-xs mt-1 ${dailyDone ? 'text-graphite/60' : 'text-white/80'}`}>
              {dailyDone ? 'A new set arrives tomorrow.' : 'Takes about three minutes.'}
            </div>
          </div>
          <Link to="/daily" className={`press shrink-0 px-5 py-3 rounded font-medium text-sm ${dailyDone ? 'border border-mint/40 text-graphite' : 'bg-white text-flame'}`}>
            {dailyDone ? 'See result' : 'Start'}
          </Link>
        </div>
      {/* Headline stats */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-[1.3fr_1fr_1fr] mb-4">
        {tested.length === 0 ? (
        <div className="col-span-2 md:col-span-1 hero-glow text-white rounded-3xl p-4 sm:p-5 rise sheen shadow-pop flex items-center gap-4" style={{ '--i': 1 }} data-testid="cgpa-card">
          <span className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-2xl shrink-0" aria-hidden="true">🎓</span>
          <span className="min-w-0">
            <span className="block font-display text-base font-bold leading-tight">Unlock your CGPA</span>
            <span className="block text-[13px] text-white/75 mt-0.5">Take your first course test and your CGPA appears here.</span>
          </span>
        </div>
        ) : (
        <div className="col-span-2 md:col-span-1 hero-glow text-white rounded-3xl p-5 sm:p-7 rise sheen shadow-pop" style={{ '--i': 1 }} data-testid="cgpa-card">
          <div className="font-mono text-[11px] text-white/60 uppercase tracking-wide mb-2">Your CGPA</div>
          <div className="font-display text-[44px] sm:text-6xl font-bold leading-none">
            {gpa.gpa === null ? '—' : gpaShown}
            <span className="text-lg text-white/40"> / 5.00</span>
          </div>
          <div className="text-sm text-white/70 mt-3">
            {tested.length === 0 && 'Take a course test to start your CGPA.'}
            {tested.length > 0 && gpa.gpa !== null && cls && (
              <>
                {cls.name}
                {cls.nextName && ` · ${cls.pointsToNext.toFixed(2)} points to ${cls.nextName}`}
              </>
            )}
          </div>
          {gpa.gpa !== null && gpa.assumed.length > 0 && (
            <div className="text-[11.5px] text-white/50 mt-2" data-testid="cgpa-estimate">
              Estimate: credit units are still being added, so {gpa.assumed.join(', ')} count as 1 unit each.
            </div>
          )}
          <Link to="/results" className="inline-block text-sm text-white/80 underline underline-offset-4 mt-2 py-2">
            Full result slip
          </Link>
        </div>
        )}

        <div className="bg-white border border-line rounded-2xl p-4 sm:p-6 rise" style={{ '--i': 2 }} data-testid="goal-card">
          <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide mb-3">Today's goal</div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <Ring pct={goalPct} hit={answeredToday >= DAILY_GOAL} />
            <div>
              <div className="font-display text-2xl font-bold leading-none">
                {answeredShown}<span className="text-graphite/40 text-base"> / {DAILY_GOAL}</span>
              </div>
              <div className="text-xs text-graphite/60 mt-1.5">
                {answeredToday >= DAILY_GOAL ? 'Goal reached. Well done!' : 'questions answered'}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-line rounded-2xl p-4 sm:p-6 rise" style={{ '--i': 3 }} data-testid="streak-card">
          <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide mb-3">Study streak</div>
          <div className="font-display text-3xl sm:text-4xl font-bold leading-none">
            {streak > 0 && <span className="flicker mr-1.5 text-3xl" aria-hidden="true">🔥</span>}{streakShown}<span className="text-graphite/40 text-base"> day{streak === 1 ? '' : 's'}</span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mt-3 sm:mt-4">
            {week.map((d, di) => (
              <div key={d.key} className="flex flex-col items-center gap-1 min-w-0">
                <div
                  style={{ '--i': di }}
                  className={`w-full aspect-square max-w-7 rounded-md text-[11px] flex items-center justify-center ${
                    d.active ? 'bg-mint text-white pop' : 'bg-paper-2 text-transparent'
                  } ${d.isToday ? 'ring-2 ring-cobalt/40' : ''}`}
                >
                  ✓
                </div>
                <span className="text-[11px] text-graphite/50">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rank, XP and daily challenge */}
      {newBadges.length > 0 && (
        <section className="bg-flame-pale border border-flame/25 rounded-2xl p-5 mb-4 flex items-center gap-4 pop-now" data-testid="new-badge" role="status">
          <Confetti />
          <div className="text-3xl" aria-hidden="true">{newBadges[0].icon}</div>
          <div className="min-w-0">
            <div className="font-mono text-[11px] text-flame uppercase tracking-wide">Badge unlocked</div>
            <div className="font-display text-base font-semibold">
              {newBadges.map((b) => b.name).join(', ')}
            </div>
          </div>
          <Link to="/achievements" className="press ml-auto shrink-0 text-[13px] font-medium text-flame px-3 py-2.5">View</Link>
        </section>
      )}

      {/* Courses */}
      <section className="mb-10" data-testid="courses-section">
        <div className="flex items-end justify-between mb-4 rise" style={{ '--i': 5 }}>
          <h2 className="font-display text-xl font-semibold -tracking-wide">My courses</h2>
          <Link to="/add-courses" className="text-sm text-cobalt font-medium py-2">+ Add or remove courses</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((c, ci) => (
            <CourseProgressCard key={c.code} c={c} index={ci} />
          ))}
        </div>
      </section>

      <Link to="/jamb" className="press lift mb-5 flex items-center gap-4 hero-glow text-white rounded-2xl p-4 sm:p-5 shadow-pop relative overflow-hidden" data-testid="jamb-entry">
        <span className="w-12 h-12 rounded-2xl bg-zest text-night flex items-center justify-center text-[24px] flex-shrink-0" aria-hidden="true">🎯</span>
        <span className="flex-1 text-[14px] leading-snug"><span className="block font-display font-extrabold text-[17px]">JAMB and Post-UTME</span>Countdown to UTME 2027, past questions and timed mocks in all 11 subjects.</span>
        <span className="chip bg-white text-night font-extrabold">Open</span>
      </Link>
      {/* Set-up nudges and extras, after the main study actions */}
      <CgpaReminder />
      <DepartmentPrompt profile={profile} />
      <StudyPlanCard />
      <PromotionCard />
      <ToolsCard />
      <InstallCard />
      <ExamCountdown />
      <PromoterInvite />
      <section className="mb-4">
        <Link to="/achievements" className="press block bg-white border border-line rounded-2xl p-5 sm:p-6 rise" style={{ '--i': 3 }} data-testid="rank-card">
          <div className="flex items-center gap-4">
            <div className="text-4xl" aria-hidden="true">{game.rank.rank.icon}</div>
            <div className="min-w-0">
              <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide">Your rank</div>
              <div className="font-display text-xl font-semibold leading-tight">{game.rank.rank.name}</div>
            </div>
            <div className="ml-auto text-right">
              <div className="font-display text-2xl font-bold leading-none">{xpShown}</div>
              <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide mt-1">XP</div>
            </div>
          </div>
          <div className="h-2 bg-paper-2 rounded-full overflow-hidden mt-4" role="progressbar" aria-valuenow={game.rank.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next rank">
            <div className="h-full bg-flame rounded-full transition-all duration-700" style={{ width: `${game.rank.pct}%` }} />
          </div>
          <div className="text-xs text-graphite/60 mt-2">
            {game.rank.next ? `${game.rank.xpToNext} XP to ${game.rank.next.name}` : 'Top rank reached'} · {game.badges.filter((b) => b.earned).length} of {game.badges.length} badges
          </div>
        </Link>

      </section>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mb-10 items-start [&>*]:min-w-0">
        {/* Weak topics */}
        <section className="bg-white border border-line rounded-2xl p-6 rise" style={{ '--i': 7 }} data-testid="weak-card">
          <h2 className="font-display text-lg font-semibold mb-1">Needs your attention</h2>
          <p className="text-xs text-graphite/60 mb-4">Topics where you scored under 60% recently.</p>
          {weak.length === 0 ? (
            <p className="text-sm text-graphite/60">
              Nothing weak yet. Practise a few topics and the ones that need work will show up here.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {weak.map((w) => (
                <div key={`${w.courseCode}-${w.topicId}`} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{w.topicName}</div>
                    <div className="text-xs text-graphite/50 font-mono">
                      {displayCode(w.courseCode)} · {Math.round(w.accuracy * 100)}% correct
                    </div>
                  </div>
                  <Link
                    to={`/course/${w.courseCode}/practice/${w.topicId}`}
                    className="press shrink-0 text-[13px] font-medium text-white bg-cobalt px-4 py-2.5 rounded"
                  >
                    Practise
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <FocusTimer />
          <section className="bg-mint-pale border border-mint/20 rounded-2xl p-6 rise" style={{ '--i': 9 }} data-testid="tip-card">
            <div className="font-mono text-[11px] text-mint uppercase tracking-wide mb-2">Study tip</div>
            <div className="font-display text-[15px] font-semibold mb-1.5">{tip.title}</div>
            <p className="text-sm text-graphite/70 leading-relaxed">{tip.body}</p>
          </section>
        </div>
      </div>
      <div className="mt-8 text-center text-[13px] text-graphite/55">
        <Link to="/account" className="inline-block py-2 px-2 underline underline-offset-4" data-testid="account-link">
          Account and password
        </Link>
      </div>
    </div>
  )
}

function Ring({ pct, hit }) {
  const r = 26
  const c = 2 * Math.PI * r
  const [shown, setShown] = useState(reducedMotion() ? pct : 0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className={`shrink-0 ${hit ? 'glow-ring' : ''}`} role="img" aria-label={`${pct}% of daily goal`}>
      <circle cx="32" cy="32" r={r} fill="none" stroke="#F1F0EA" strokeWidth="7" />
      <circle
        cx="32" cy="32" r={r} fill="none" stroke={hit ? '#0F9E72' : '#2451E0'} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * shown) / 100} transform="rotate(-90 32 32)"
        style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.3s' }}
      />
      <text x="32" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill="#14171C">{pct}%</text>
    </svg>
  )
}

function CourseProgressCard({ c, index = 0 }) {
  const { profile, isAdmin } = useAuth()
  const full = hasFullAccess(profile, isAdmin)
  if (!c.ready) {
    return (
      <div className="bg-white border border-line rounded-xl p-5 opacity-70">
        <div className="font-mono text-xs text-cobalt-deep font-medium mb-2">{String(c.code).split('~')[0]}</div>
        {c.title && <div className="text-sm font-medium mb-1">{c.title}</div>}
        <div className="text-sm text-graphite/60">Notes and questions for this course are coming soon.</div>
      </div>
    )
  }
  const pct = c.pct
  const grade = c.last ? scoreToGrade(c.last.score) : null
  return (
    <div className="bg-white border border-line rounded-xl p-5 flex flex-col lift rise" style={{ '--i': index + 6 }} data-testid={`course-${c.code}`}>
      <Link to={`/course/${c.code}`} className="block mb-4">
        <div className="flex justify-between items-start mb-2 min-h-[26px]">
          <span className="font-mono text-xs text-cobalt-deep font-medium">{displayCode(c.code)}</span>
          {grade && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-cobalt-pale text-cobalt-deep">
              {c.last.score}/100 · {grade.letter}
            </span>
          )}
        </div>
        <div className="font-display text-[15px] font-semibold leading-snug">{c.title}</div>
      </Link>

      <div className="h-2 bg-paper-2 rounded-full overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-cobalt rounded-full bar-grow" style={{ width: `${pct}%`, '--i': index }} />
      </div>
      <div className="text-[11.5px] text-graphite/60 mt-1.5 mb-4">
        {c.covered === 0 ? 'Not started' : `${c.covered} of ${c.total} ${c.unit} · ${pct}%`}
        {c.accuracy !== null && ` · ${c.accuracy}% accuracy`}
      </div>

      <div className="mt-auto flex gap-2">
        <Link
          to={c.next && !topicLocked(c.next, profile, isAdmin) ? `/course/${c.code}/read/${c.next.id}` : c.next ? `/unlock?course=${encodeURIComponent(c.code)}` : `/course/${c.code}`}
          className="press flex-1 text-center text-[13px] font-medium bg-cobalt text-white py-2.5 rounded"
        >
          {c.covered === 0 ? 'Start' : c.next ? (topicLocked(c.next, profile, isAdmin) ? 'Unlock' : 'Continue') : 'Revise'}
        </Link>
        <Link to={full ? `/course/${c.code}/test` : `/unlock?course=${encodeURIComponent(c.code)}&why=test`} className="press flex-1 text-center text-[13px] font-medium border border-line py-2.5 rounded hover:border-cobalt">
          {!full ? '🔒 Test' : c.draft ? 'Resume test' : c.last ? 'Retake test' : 'Take test'}
        </Link>
      </div>
    </div>
  )
}

const MODES = { focus: { label: 'Focus', mins: 25 }, rest: { label: 'Break', mins: 5 } }

function FocusTimer() {
  const [mode, setMode] = useState('focus')
  const [left, setLeft] = useState(MODES.focus.mins * 60)
  const [endAt, setEndAt] = useState(null) // set while running, so the timer stays right if the tab sleeps
  const [done, setDone] = useState(false)
  const tick = useRef(null)

  useEffect(() => {
    if (!endAt) return undefined
    tick.current = setInterval(() => {
      const remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        setEndAt(null)
        setDone(true)
        try { navigator.vibrate?.(300) } catch { /* not supported */ }
      }
    }, 500)
    return () => clearInterval(tick.current)
  }, [endAt])

  function switchMode(m) {
    setMode(m)
    setEndAt(null)
    setDone(false)
    setLeft(MODES[m].mins * 60)
  }
  function toggle() {
    if (endAt) {
      setEndAt(null)
    } else {
      setDone(false)
      setEndAt(Date.now() + (left || MODES[mode].mins * 60) * 1000)
    }
  }
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <section className="bg-white border border-line rounded-2xl p-6" data-testid="timer-card">
      <div className="flex items-center justify-between mb-3">
        <div className="font-mono text-[11px] text-graphite/50 uppercase tracking-wide">Focus timer</div>
        <div className="flex gap-1">
          {Object.entries(MODES).map(([k, m]) => (
            <button
              key={k}
              onClick={() => switchMode(k)}
              className={`press text-xs px-3 py-2 rounded font-medium ${mode === k ? 'bg-graphite text-white' : 'text-graphite/60'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <div className="font-display text-4xl font-bold leading-none mb-2" data-testid="timer-time">{mm}:{ss}</div>
      <div className="text-xs text-graphite/60 mb-4 min-h-[16px]">
        {done ? (mode === 'focus' ? 'Session done. Take a 5-minute break.' : 'Break over. Back to it!') : 'One session, one topic. No phone.'}
      </div>
      <div className="flex gap-2">
        <button onClick={toggle} className="press flex-1 bg-cobalt text-white text-[13px] font-medium py-2.5 rounded">
          {endAt ? 'Pause' : left === MODES[mode].mins * 60 ? 'Start' : 'Resume'}
        </button>
        <button onClick={() => switchMode(mode)} className="press px-4 border border-line text-[13px] font-medium py-2.5 rounded">
          Reset
        </button>
      </div>
    </section>
  )
}

// Shown only when the phone has animations switched off. Lets the student turn them on for this app.
function MotionNotice() {
  if (!systemPrefersReduced()) return null
  const forced = getMotionChoice() === 'full'
  function change() {
    setMotionChoice(forced ? 'system' : 'full')
    window.location.reload()
  }
  return (
    <div className="bg-flame-pale border border-flame/20 rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-2 text-[13.5px]" data-testid="motion-notice">
      <span className="text-graphite/75">
        {forced
          ? 'Animations are on, even though your phone has them switched off.'
          : 'Your phone has animations switched off, so Alma Online is showing the still version.'}
      </span>
      <button onClick={change} className="press font-medium text-flame py-2">
        {forced ? 'Follow my phone setting' : 'Turn animations on'}
      </button>
    </div>
  )
}
