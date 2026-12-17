// The "online university" rules, kept free of storage and screens so they can be tested on their own.
//
//  - A student has a LEVEL (100 to 600). Students with no level saved are 100 level (everyone who joined before levels existed).
//  - Every topic ends with a TOPIC TEST (its past questions). 50% or more passes the topic.
//  - When every topic of a course is passed, the student can write the COURSE EXAM. 40 or more passes (grade E and above).
//  - When every course that has content is passed, the student is PROMOTED to the next level.
//  - Students above 100 level are asked for their CGPA. It is optional, but they are reminded until they give it.

// Most programmes end at 400 or 500 level; six-year programmes (for example Medicine and Dentistry) go to 600.
export const LEVELS = [100, 200, 300, 400, 500, 600]
export const TOPIC_PASS_PCT = 50
export const EXAM_PASS_SCORE = 40
export const CGPA_REMINDER_DAYS = 3

export function effectiveLevel(profile) {
  const n = Number(profile && profile.level)
  return LEVELS.includes(n) ? n : 100
}

export function nextLevel(level) {
  const i = LEVELS.indexOf(level)
  return i >= 0 && i < LEVELS.length - 1 ? LEVELS[i + 1] : null
}

/** Accepts "3.45" or 3.45; returns a number from 0 to 5 (two decimals) or null when it is not valid. */
export function parseCgpa(input) {
  if (input === null || input === undefined || String(input).trim() === '') return null
  const n = Number(String(input).trim())
  if (!Number.isFinite(n) || n < 0 || n > 5) return null
  return Math.round(n * 100) / 100
}

export const asksForCgpa = (profile) => effectiveLevel(profile) > 100

/** True while a student above 100 level has not given a CGPA and the last reminder was dismissed 3+ days ago (or never). */
export function cgpaReminderDue(profile, lastDismissedMs, nowMs = Date.now()) {
  if (!profile || !asksForCgpa(profile)) return false
  if (typeof profile.cgpa === 'number') return false
  if (!lastDismissedMs) return true
  return nowMs - lastDismissedMs >= CGPA_REMINDER_DAYS * 86400000
}

export const PACES = [
  { id: 'intensive', label: 'Fast', weeks: 8, blurb: 'Finish in about 8 weeks. For students who can study most days.' },
  { id: 'steady', label: 'Steady', weeks: 14, blurb: 'Finish in about 14 weeks, the length of a semester.' },
  { id: 'relaxed', label: 'Relaxed', weeks: 24, blurb: 'Finish in about 24 weeks. A gentle pace beside school or work.' }
]
export const paceById = (id) => PACES.find((p) => p.id === id) || null

/**
 * Where a student stands against the pace they chose.
 * doneFraction: 0..1 across their courses. startedMs: when they chose the pace.
 * Returns { weeks, weekNo, targetPct, donePct, state: 'ahead'|'on-track'|'behind'|'finished', finishMs, topicsPerWeek }
 */
export function paceStatus({ paceId, startedMs, doneFraction, totalTopics, nowMs = Date.now() }) {
  const pace = paceById(paceId)
  if (!pace || !startedMs) return null
  const elapsedDays = Math.max(0, (nowMs - startedMs) / 86400000)
  const target = Math.min(1, elapsedDays / (pace.weeks * 7))
  const done = Math.max(0, Math.min(1, doneFraction || 0))
  let state = 'on-track'
  if (done >= 0.999) state = 'finished'
  else if (done >= target + 0.08) state = 'ahead'
  else if (done < target - 0.08) state = 'behind'
  return {
    weeks: pace.weeks,
    weekNo: Math.min(pace.weeks, Math.floor(elapsedDays / 7) + 1),
    targetPct: Math.round(target * 100),
    donePct: Math.round(done * 100),
    state,
    finishMs: startedMs + pace.weeks * 7 * 86400000,
    topicsPerWeek: totalTopics ? Math.max(1, Math.ceil(totalTopics / pace.weeks)) : 0
  }
}

/**
 * One course's place on the road to promotion.
 * c: { topicsTotal, topicsPassed, examScore (latest, or null) }
 */
export function courseStage(c) {
  if (c.examScore !== null && c.examScore !== undefined) {
    return c.examScore >= EXAM_PASS_SCORE ? 'passed' : 'failed'
  }
  return c.topicsPassed >= c.topicsTotal ? 'exam-ready' : 'learning'
}

/**
 * courses: [{ code, hasContent, topicsTotal, topicsPassed, examScore }]
 * A course whose notes are not published yet cannot be studied or examined, so it does not hold anyone back; it is counted as `pending`.
 */
export function promotionStatus(courses) {
  const live = courses.filter((c) => c.hasContent)
  const pending = courses.length - live.length
  const stages = live.map((c) => ({ code: c.code, stage: courseStage(c) }))
  const passed = stages.filter((s) => s.stage === 'passed').length
  return {
    live: live.length,
    pending,
    passed,
    stages,
    eligible: live.length > 0 && passed === live.length,
    examReady: stages.filter((s) => s.stage === 'exam-ready' || s.stage === 'failed').map((s) => s.code)
  }
}
