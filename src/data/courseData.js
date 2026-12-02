import { ENS211 } from './ens211_meta.js'
import catalog from './generated/catalog.json'

// Course content is split in two so the first page load stays light:
//  - A small index (generated/catalog.json, rebuilt automatically by vite from the JSON files in
//    this folder) gives every course its topic list, titles and question counts. getCourse() and
//    getAllCourses() read only this, so they stay synchronous.
//  - The big files (<code>_notes.json, <code>_questions.json) are downloaded per course, only when a
//    student opens Practice, a course Test or a notes-only topic: loadCourseQuestions / loadCourseNotes.
// User accounts, scores, streaks, and CGPA live in Firestore (src/lib/firebase.js).
//
// To add a course: put <code>_notes.json and <code>_questions.json (and optionally
// <code>_lessons.json) in this folder, then add one entry to META below.
function buildCourseTopics(code) {
  return (catalog[code]?.topics || []).map((t, index) => ({
    id: t.id,
    title: t.title,
    isFree: index === 0, // first topic free, matches the freemium model
    questionCount: t.questionCount // verified questions only (needsReview ones are held back)
  }))
}

const META = {
  PHY101: {
    code: 'PHY101',
    title: 'Elementary/General Physics I',
    faculty: 'Sciences',
    creditUnits: 2
  },
  PHY103: {
    code: 'PHY103',
    title: 'General Physics III — Thermal Physics & Properties of Matter',
    faculty: 'Sciences',
    creditUnits: 2
  },
  PHY104: {
    code: 'PHY104',
    title: 'General Physics IV — Vibrations, Waves & Optics',
    faculty: 'Sciences',
    creditUnits: 2
  },
  CHM101: {
    code: 'CHM101',
    title: 'General Chemistry I',
    faculty: 'Sciences',
    creditUnits: 2
  },
  CHM107: {
    code: 'CHM107',
    title: 'Chemistry Practical',
    faculty: 'Sciences',
    // creditUnits intentionally not set yet: excluded from CGPA until supplied
  },
  MTH101: {
    code: 'MTH101',
    title: 'Algebra and Trigonometry',
    faculty: 'Sciences',
    // creditUnits intentionally not set yet: excluded from CGPA until supplied
  },
  MTH103: {
    code: 'MTH103',
    title: 'Vectors, Geometry and Dynamics',
    faculty: 'Sciences',
    // creditUnits intentionally not set yet: excluded from CGPA until supplied
  },
  BOT101: {
    code: 'BOT101',
    title: 'Introduction to Plant Biology I',
    faculty: 'Sciences',
    // title is a placeholder; creditUnits intentionally not set yet
  },
  BIO101: {
    code: 'BIO101',
    title: 'Introductory Biology',
    faculty: 'Sciences',
    // title is a placeholder; creditUnits intentionally not set yet
  },
  ZOO101: {
    code: 'ZOO101',
    title: 'Functional Zoology',
    faculty: 'Sciences',
    // title is from the exam paper heading; creditUnits intentionally not set yet
  },
  CSC101: {
    code: 'CSC101',
    title: 'Introduction to Computing',
    faculty: 'Sciences',
    // title is from the exam paper heading; creditUnits intentionally not set yet
  },
  CSC102: {
    code: 'CSC102',
    title: 'Programming Essentials',
    faculty: 'Sciences',
    // title is a placeholder; creditUnits intentionally not set yet
  },
  STA112: {
    code: 'STA112',
    title: 'Probability I',
    faculty: 'Sciences',
    // title is from the exam paper heading; creditUnits intentionally not set yet
  },
  GST101: {
    code: 'GST101',
    title: 'Use of English and Library',
    faculty: 'General Studies',
    // title is from the exam paper heading; creditUnits intentionally not set yet
  },
  GST102: {
    code: 'GST102',
    title: 'Nigerian Peoples and Culture',
    faculty: 'General Studies',
    // title is from the exam paper heading; creditUnits intentionally not set yet
  },
  [ENS211.code]: {
    code: ENS211.code,
    title: ENS211.title,
    faculty: ENS211.faculty,
    creditUnits: ENS211.creditUnits,
    // built from the lecture text; the question bank is generated from it (not past questions)
  }
}

// Courses whose content files are missing from the index are left out rather than shown broken.
const courses = Object.fromEntries(
  Object.entries(META)
    .map(([code, meta]) => [code, { ...meta, topics: buildCourseTopics(code) }])
    .filter(([, c]) => c.topics.length > 0)
)

export function getCourse(code) {
  return courses[code] || null
}

export function getAllCourses() {
  return Object.values(courses)
}

// ---- lazy content ---------------------------------------------------------------------------
const notesFiles = import.meta.glob('./*_notes.json')
const questionFiles = import.meta.glob('./*_questions.json')
const pick = (files, code, kind) => files[`./${code.toLowerCase()}_${kind}.json`]

const cache = { notes: new Map(), questions: new Map() }

function loadKind(kind, files, code, merge) {
  const course = getCourse(code)
  if (!course) return Promise.resolve(null)
  if (!cache[kind].has(code)) {
    const load = pick(files, code, kind)
    if (!load) return Promise.reject(new Error(`No ${kind} file for ${code}`))
    const p = load().then((mod) => {
      const data = mod.default || mod
      const byId = Object.fromEntries(data.topics.map((t) => [t.id, t]))
      return { ...course, topics: course.topics.map((t) => ({ ...t, ...merge(byId[t.id]) })) }
    })
    // a failed download is not remembered, so "Try again" really retries
    p.catch(() => cache[kind].delete(code))
    cache[kind].set(code, p)
  }
  return cache[kind].get(code)
}

/** Resolves to the course with `questions` on every topic (needsReview ones removed). */
export function loadCourseQuestions(code) {
  return loadKind('questions', questionFiles, code, (qt) => ({
    questions: qt ? qt.questions.filter((q) => !q.needsReview) : []
  }))
}

/** Resolves to the course with `notes` and `keyFormula` on every topic. */
export function loadCourseNotes(code) {
  return loadKind('notes', notesFiles, code, (nt) => ({ notes: nt?.notes || '', keyFormula: nt?.keyFormula }))
}
