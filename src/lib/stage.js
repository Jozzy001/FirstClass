// Which part of Alma Online a student belongs to.
//   exam       = JAMB or Post-UTME candidates (they see the exam-prep side only)
//   university = everyone else (they see courses, CGPA and levels only)
// A student's saved "track" decides it. Accounts made before tracks existed have none, and are university students.

export function stageOf(profile) {
  const t = profile?.track
  return t === 'jamb' || t === 'postutme' ? 'exam' : 'university'
}

export const isExam = (profile) => stageOf(profile) === 'exam'
export const isUniversity = (profile) => stageOf(profile) === 'university'

/** Where a student's "home" is. */
export function homeFor(profile) {
  if (profile?.track === 'jamb') return '/jamb'
  if (profile?.track === 'postutme') return '/postutme'
  return '/'
}

/** The leaderboard group: exam candidates compete with each other, university students with each other. */
export const boardGroup = (profile) => (stageOf(profile) === 'exam' ? 'exam' : 'uni')
