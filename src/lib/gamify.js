// XP, levels and badges.
//
// Nothing here is stored. Everything is worked out from what the student has already done (lesson
// exercises, practice runs, tests, notes opened, daily challenges), so it works for existing students
// straight away, follows them to any device through the normal progress sync, and can never drift out
// of step with their results. The only thing remembered on the device is which badges were already
// shown to them (see seenBadges), so a "new badge" message appears once.

import { dayKey, getGameData } from './store.js'

// ---- XP -------------------------------------------------------------------------------------
export const XP_RULES = {
  exerciseRight: 6, // a lesson exercise answered correctly the first time
  exerciseWrong: 2, // ...and for trying
  topicOpened: 10, // opened a topic's notes
  questionRight: 3, // practice or test question answered correctly
  questionWrong: 1,
  testBase: 40, // finishing a course test
  testPerPoint: 0.5, // plus half the score out of 100
  dailyRight: 10,
  dailyFinish: 20,
  activeDay: 5 // for every day the student studied
}

// Ranks, named after how Nigerian degrees are classified.
export const RANKS = [
  { name: 'Fresher', from: 0, icon: '🌱' },
  { name: 'Scholar', from: 250, icon: '📘' },
  { name: "Dean's Lister", from: 800, icon: '🎓' },
  { name: 'Honours', from: 2000, icon: '🏅' },
  { name: 'Distinction', from: 4500, icon: '🏆' },
  { name: 'First Class', from: 9000, icon: '👑' }
]

export function rankFor(xp) {
  let i = 0
  for (let r = 0; r < RANKS.length; r++) if (xp >= RANKS[r].from) i = r
  const rank = RANKS[i]
  const next = RANKS[i + 1] || null
  const span = next ? next.from - rank.from : 1
  return {
    index: i,
    rank,
    next,
    xpIntoRank: xp - rank.from,
    xpToNext: next ? next.from - xp : 0,
    pct: next ? Math.min(100, Math.round(((xp - rank.from) / span) * 100)) : 100
  }
}

function exerciseCounts(lessons) {
  let right = 0
  let wrong = 0
  for (const rec of Object.values(lessons)) {
    if (!rec || typeof rec !== 'object') continue
    for (const [k, a] of Object.entries(rec)) {
      if (k === 'at' || !a || typeof a !== 'object') continue
      if (a.ok) right += 1
      else wrong += 1
    }
  }
  return { right, wrong }
}

function longestStreak(days) {
  const sorted = [...days].sort()
  let best = 0
  let run = 0
  let prev = null
  for (const d of sorted) {
    if (prev) {
      const a = new Date(prev + 'T00:00:00')
      a.setDate(a.getDate() + 1)
      run = dayKey(a) === d ? run + 1 : 1
    } else run = 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Everything the game screens need, from the student's saved progress. */
export function getGameState() {
  const g = getGameData()
  const ex = exerciseCounts(g.lessons)

  const days = new Set()
  for (const r of g.topics) days.add(dayKey(r.takenAt))
  for (const t of g.tests) days.add(dayKey(t.takenAt))
  for (const at of Object.values(g.studied)) days.add(dayKey(at))
  for (const rec of Object.values(g.lessons)) if (rec && rec.at) days.add(dayKey(rec.at))
  for (const d of Object.keys(g.daily)) days.add(d)

  let qRight = 0
  let qTotal = 0
  let flawless = false
  const coursesTouched = new Set()
  for (const r of g.topics) {
    qRight += r.correct || 0
    qTotal += r.total || 0
    coursesTouched.add(r.courseCode)
    if (r.total >= 5 && r.correct === r.total) flawless = true
  }
  const dailyDays = Object.keys(g.daily)
  let dRight = 0
  let dTotal = 0
  for (const d of dailyDays) {
    dRight += g.daily[d].correct || 0
    dTotal += g.daily[d].total || 0
  }
  const topicsOpened = new Set([
    ...Object.keys(g.studied),
    ...Object.keys(g.lessons).map((k) => k.split('::').slice(0, 2).join('::'))
  ])
  for (const k of topicsOpened) coursesTouched.add(k.split('::')[0])
  for (const t of g.tests) coursesTouched.add(t.courseCode)

  const bestScore = g.tests.reduce((m, t) => Math.max(m, t.score || 0), 0)

  const parts = {
    exercises: ex.right * XP_RULES.exerciseRight + ex.wrong * XP_RULES.exerciseWrong,
    notes: topicsOpened.size * XP_RULES.topicOpened,
    questions: (qRight * XP_RULES.questionRight) + ((qTotal - qRight) * XP_RULES.questionWrong),
    tests: g.tests.reduce((s, t) => s + XP_RULES.testBase + Math.round((t.score || 0) * XP_RULES.testPerPoint), 0),
    daily: dRight * XP_RULES.dailyRight + dailyDays.length * XP_RULES.dailyFinish,
    days: days.size * XP_RULES.activeDay
  }
  const xp = Math.round(Object.values(parts).reduce((a, b) => a + b, 0))

  const stats = {
    exercisesDone: ex.right + ex.wrong,
    topicsOpened: topicsOpened.size,
    questionsAnswered: qTotal + dTotal + ex.right + ex.wrong,
    testsTaken: g.tests.length,
    bestScore,
    flawless,
    longestStreak: longestStreak(days),
    dailyDone: dailyDays.length,
    courses: coursesTouched.size,
    activeDays: days.size
  }

  return { xp, parts, rank: rankFor(xp), stats, badges: BADGES.map((b) => evalBadge(b, stats)) }
}

// ---- Badges ---------------------------------------------------------------------------------
// value/target drive both "earned" and the progress bar shown on locked badges.
export const BADGES = [
  { id: 'first-steps', icon: '👣', name: 'First Steps', desc: 'Open your first topic or answer a lesson exercise.', value: (s) => Math.min(1, s.topicsOpened + s.exercisesDone), target: 1 },
  { id: 'bookworm', icon: '📖', name: 'Bookworm', desc: 'Open the notes for 5 topics.', value: (s) => s.topicsOpened, target: 5 },
  { id: 'scholar', icon: '🧠', name: 'Deep Reader', desc: 'Open the notes for 25 topics.', value: (s) => s.topicsOpened, target: 25 },
  { id: 'explorer', icon: '🧭', name: 'Explorer', desc: 'Study in 3 different courses.', value: (s) => s.courses, target: 3 },
  { id: 'century', icon: '💯', name: 'Century', desc: 'Answer 100 questions.', value: (s) => s.questionsAnswered, target: 100 },
  { id: 'grinder', icon: '⚙️', name: 'Grinder', desc: 'Answer 500 questions.', value: (s) => s.questionsAnswered, target: 500 },
  { id: 'machine', icon: '🚀', name: 'Question Machine', desc: 'Answer 2,000 questions.', value: (s) => s.questionsAnswered, target: 2000 },
  { id: 'flawless', icon: '✨', name: 'Flawless', desc: 'Get every question right in a practice run of 5 or more.', value: (s) => (s.flawless ? 1 : 0), target: 1 },
  { id: 'test-taker', icon: '📝', name: 'Test Taker', desc: 'Finish your first course test.', value: (s) => Math.min(1, s.testsTaken), target: 1 },
  { id: 'first-a', icon: '🅰️', name: 'First Class Mind', desc: 'Score 70 or more in a course test.', value: (s) => s.bestScore, target: 70 },
  { id: 'perfect', icon: '🎯', name: 'Bullseye', desc: 'Score 100 in a course test.', value: (s) => s.bestScore, target: 100 },
  { id: 'streak-3', icon: '🔥', name: 'On Fire', desc: 'Study 3 days in a row.', value: (s) => s.longestStreak, target: 3 },
  { id: 'streak-7', icon: '🗓️', name: 'Full Week', desc: 'Study 7 days in a row.', value: (s) => s.longestStreak, target: 7 },
  { id: 'streak-30', icon: '🏔️', name: 'Unstoppable', desc: 'Study 30 days in a row.', value: (s) => s.longestStreak, target: 30 },
  { id: 'daily-1', icon: '☀️', name: 'Daily Starter', desc: 'Finish a daily challenge.', value: (s) => s.dailyDone, target: 1 },
  { id: 'daily-7', icon: '🏆', name: 'Daily Devotee', desc: 'Finish 7 daily challenges.', value: (s) => s.dailyDone, target: 7 }
]

function evalBadge(b, stats) {
  const value = Math.min(b.target, b.value(stats))
  return { id: b.id, icon: b.icon, name: b.name, desc: b.desc, value, target: b.target, earned: value >= b.target }
}

// ---- "new badge" messages -------------------------------------------------------------------
const SEEN_KEY = 'fc_badges_seen_v1'

function seenKey(uid) {
  return SEEN_KEY + (uid ? `_${uid}` : '')
}

/**
 * Badges earned since the student last looked. The very first time (nothing remembered yet) the current
 * badges are simply recorded, so an existing student is not greeted with a pile of old badges.
 */
export function takeNewBadges(uid, badges) {
  const earned = badges.filter((b) => b.earned)
  try {
    const raw = window.localStorage.getItem(seenKey(uid))
    const seen = raw ? JSON.parse(raw) : null
    const ids = earned.map((b) => b.id)
    if (!Array.isArray(seen)) {
      window.localStorage.setItem(seenKey(uid), JSON.stringify(ids))
      return []
    }
    const fresh = earned.filter((b) => !seen.includes(b.id))
    if (fresh.length) window.localStorage.setItem(seenKey(uid), JSON.stringify([...new Set([...seen, ...ids])]))
    return fresh
  } catch {
    return [] // storage blocked: never nag
  }
}

// ---- daily challenge ------------------------------------------------------------------------
export const DAILY_SIZE = 5

/** Small deterministic random generator, so the same student gets the same five questions all day. */
export function seededRandom(seedText) {
  let h = 1779033703 ^ seedText.length
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle(items, rand) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
