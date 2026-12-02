// Step-by-step lessons live in src/data/<course>_lessons.json. Adding a file there is enough:
// the small index (src/data/generated/catalog.json, rebuilt automatically by vite) picks it up, and
// topics without a lesson fall back to the short notes.
//
// Two layers so the first page load stays light:
//  - SYNC  getLessonSections / topicHasLesson / courseHasLessons read the small index only
//          (section ids and exercise counts), which is all that progress bars and the dashboard need.
//  - ASYNC loadLesson downloads the full lesson text, one file per course, only when a lesson is opened.
import catalog from '../data/generated/catalog.json'

const lessonFiles = import.meta.glob('../data/*_lessons.json') // lazy: one chunk per course
const loaders = {}
for (const [path, load] of Object.entries(lessonFiles)) {
  const code = path.split('/').pop().split('_')[0].toUpperCase()
  loaders[code] = load
}

const cache = new Map() // courseCode -> Promise<{ [topicId]: lesson }>

/** [{ id, exerciseCount }] for a topic's lesson, or null when the topic has no lesson. */
export function getLessonSections(courseCode, topicId) {
  return catalog[courseCode]?.lessons?.[topicId] || null
}

export function topicHasLesson(courseCode, topicId) {
  return !!getLessonSections(courseCode, topicId)
}

export function courseHasLessons(courseCode) {
  const l = catalog[courseCode]?.lessons
  return !!l && Object.keys(l).length > 0
}

function loadCourseLessons(courseCode) {
  if (!cache.has(courseCode)) {
    const load = loaders[courseCode]
    if (!load) return Promise.resolve({})
    const p = load().then((mod) => {
      const data = mod.default || mod
      const map = {}
      for (const t of data.topics || []) map[t.id] = t
      return map
    })
    // a failed download (offline, flaky data) must not be remembered, so "Try again" really retries
    p.catch(() => cache.delete(courseCode))
    cache.set(courseCode, p)
  }
  return cache.get(courseCode)
}

/** Resolves to the full lesson ({ id, intro, sections, ... }) or null. Rejects if the download fails. */
export async function loadLesson(courseCode, topicId) {
  const map = await loadCourseLessons(courseCode)
  return map[topicId] || null
}
