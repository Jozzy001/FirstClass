// Courses that were renamed after some students had already added them. A student's saved course list can
// still hold the OLD code, which no longer exists: it shows as an empty course they cannot remove.
// Only codes that no longer exist belong here (old GST121 "Philosophy and Logic" is now GST124, but GST121 is
// also today's Peace and Conflict Resolution, so it cannot be mapped safely and is left alone).
export const LEGACY_COURSE_CODES = {
  ENS211: 'GET101', // Engineer in Society
  GST222: 'GST121' // Peace and Conflict Resolution
}

/** Replace old codes with their new ones and drop duplicates. Returns the same array when nothing changed. */
export function migrateCourses(courses) {
  if (!Array.isArray(courses)) return courses
  if (!courses.some((c) => LEGACY_COURSE_CODES[c])) return courses
  const out = []
  for (const c of courses) {
    const next = LEGACY_COURSE_CODES[c] || c
    if (!out.includes(next)) out.push(next)
  }
  return out
}
