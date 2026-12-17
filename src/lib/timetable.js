// A weekly study timetable. Each study block is 45 minutes with a 10 minute break after it.
export const BLOCK_MIN = 45
export const BREAK_MIN = 10
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const blocksPerDay = (minutesPerDay) => Math.max(1, Math.floor((minutesPerDay + BREAK_MIN) / (BLOCK_MIN + BREAK_MIN)))

export function fmtTime(mins) {
  const h = Math.floor(mins / 60) % 24
  const m = mins % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Share `slots` between courses by weight (largest remainder), so the shares add up to exactly `slots`. */
export function allocate(courses, slots) {
  const total = courses.reduce((n, c) => n + c.weight, 0)
  if (!courses.length || !slots) return []
  const raw = courses.map((c) => (c.weight / total) * slots)
  const out = raw.map((r) => Math.floor(r))
  let left = slots - out.reduce((a, b) => a + b, 0)
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (const { i } of order) { if (left <= 0) break; out[i] += 1; left -= 1 }
  return out
}

/**
 * days: day numbers 0..6 (0 = Monday) the student will study. courses: [{ code, weight, topic }].
 * Returns [{ day, name, blocks: [{ start, end, code, topic }] }] in day order.
 * A course is not given two blocks in a row when another course can take the slot.
 */
export function buildTimetable({ days, minutesPerDay, startMinutes, courses }) {
  const sorted = [...new Set(days)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b)
  if (!sorted.length || !courses.length) return []
  const per = blocksPerDay(minutesPerDay)
  const quota = allocate(courses, sorted.length * per)
  const left = [...quota]
  const result = []
  let prev = -1
  for (const day of sorted) {
    const blocks = []
    for (let b = 0; b < per; b++) {
      let pick = -1
      for (let i = 0; i < courses.length; i++) {
        if (left[i] <= 0) continue
        if (pick === -1) { pick = i; continue }
        const better = (i !== prev && pick === prev) || ((i !== prev) === (pick !== prev) && left[i] > left[pick])
        if (better) pick = i
      }
      if (pick === -1) break
      left[pick] -= 1
      prev = pick
      const start = startMinutes + b * (BLOCK_MIN + BREAK_MIN)
      blocks.push({ start, end: start + BLOCK_MIN, code: courses[pick].code, topic: courses[pick].topic || null })
    }
    result.push({ day, name: DAY_NAMES[day], blocks })
  }
  return result
}
