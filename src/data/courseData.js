import { GET101 } from './get101_meta.js'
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
//
// A course can share another course's content with `contentFrom: '<CODE>'` (for example GST112 is the
// Actuarial Science code for GST102's syllabus). It then uses that course's topics, notes, lessons and
// questions (so edits to the source course flow through, nothing is duplicated), while progress, results,
// drafts and CGPA stay under its own course code, because every screen keys them by course.code.
//
// An alias can also take only part of the source course: `topics: ['id', ...]` keeps just those topic
// ids (in the order listed). CHM111 and CHM122 are the first-semester and second-semester halves of the
// CHM101 content this way. Practice, tests, lesson progress and weak topics all work from the course's
// own topic list, so a subset course never shows or tests the other half. Every id listed must exist
// in the source course (checked by scripts/check-aliases.mjs and by the e2e course tests).
function buildCourseTopics(code) {
  const only = META[code]?.topics
  const all = catalog[contentCodeOf(code)]?.topics || []
  const chosen = only ? only.map((id) => all.find((t) => t.id === id)).filter(Boolean) : all
  return chosen.map((t, index) => ({
    id: t.id,
    title: t.title,
    isFree: index === 0 || META[code]?.track === 'jamb', // first topic free (freemium); JAMB subjects are open until pricing is decided
    questionCount: t.questionCount // verified questions only (needsReview ones are held back)
  }))
}

/** JAMB / Post-UTME subjects (see META). */
export function isJambCourse(code) {
  return META[code]?.track === 'jamb'
}

/** The code a student sees: ids such as STA112~ENG or MTH104~ENG show as plain STA112 or MTH104. */
export function displayCode(code) {
  // JAMB subjects show their name (Mathematics), not the internal code (JMTH)
  if (META[code]?.track === 'jamb') return META[code].title
  return String(code).split('~')[0]
}

/** The course whose content files this course uses (itself unless META says contentFrom). */
export function contentCodeOf(code) {
  return META[code]?.contentFrom || code
}

const META = {
  // JAMB / Post-UTME subjects. track:'jamb' keeps them out of the university flow: they are never in a
  // student's course list, so they cannot touch CGPA, levels or promotion. The /jamb page is their home.
  JENG: {
    code: 'JENG',
    title: 'Use of English',
    faculty: 'JAMB / Post-UTME',
    track: 'jamb'
  },
  JMTH: { code: 'JMTH', title: 'Mathematics', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JBIO: { code: 'JBIO', title: 'Biology', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JCHM: { code: 'JCHM', title: 'Chemistry', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JPHY: { code: 'JPHY', title: 'Physics', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JECO: { code: 'JECO', title: 'Economics', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JGOV: { code: 'JGOV', title: 'Government', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JLIT: { code: 'JLIT', title: 'Literature in English', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JCRS: { code: 'JCRS', title: 'Christian Religious Studies', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JACC: { code: 'JACC', title: 'Principles of Accounts', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  JCOM: { code: 'JCOM', title: 'Commerce', faculty: 'JAMB / Post-UTME', track: 'jamb' },
  PENG: { code: 'PENG', title: 'Use of English', faculty: 'Post-UTME', track: 'jamb' },
  PMTH: { code: 'PMTH', title: 'Mathematics', faculty: 'Post-UTME', track: 'jamb' },
  PPHY: { code: 'PPHY', title: 'Physics', faculty: 'Post-UTME', track: 'jamb' },
  PCHM: { code: 'PCHM', title: 'Chemistry', faculty: 'Post-UTME', track: 'jamb' },
  PBIO: { code: 'PBIO', title: 'Biology', faculty: 'Post-UTME', track: 'jamb' },
  PECO: { code: 'PECO', title: 'Economics', faculty: 'Post-UTME', track: 'jamb' },
  PGOV: { code: 'PGOV', title: 'Government', faculty: 'Post-UTME', track: 'jamb' },
  PCOM: { code: 'PCOM', title: 'Commerce', faculty: 'Post-UTME', track: 'jamb' },
  PLIT: { code: 'PLIT', title: 'Literature in English', faculty: 'Post-UTME', track: 'jamb' },
  PCRS: { code: 'PCRS', title: 'Christian Religious Studies', faculty: 'Post-UTME', track: 'jamb' },
  PIRK: { code: 'PIRK', title: 'Islamic Religious Knowledge', faculty: 'Post-UTME', track: 'jamb' },
  PVAR: { code: 'PVAR', title: 'Visual Arts', faculty: 'Post-UTME', track: 'jamb' },
  PCUR: { code: 'PCUR', title: 'Current Affairs', faculty: 'Post-UTME', track: 'jamb' },
  AMS102: {
    code: 'AMS102',
    title: 'Basic Mathematics',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  AMS104: {
    code: 'AMS104',
    title: 'Principles of Project Management',
    faculty: 'Management Sciences',
    // code is from the department list; confirm against the handbook
    creditUnits: 2
  },
  ECO101: {
    code: 'ECO101',
    title: 'Principles of Economics I',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  AMS201: {
    code: 'AMS201',
    title: 'Project Analysis and Evaluation',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  ECO102: {
    code: 'ECO102',
    title: 'Principles of Economics II',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  AMS101: {
    code: 'AMS101',
    title: 'Principles of Management',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  BUA101: {
    code: 'BUA101',
    title: 'Introduction to Business I',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  BUA102: {
    code: 'BUA102',
    title: 'Introduction to Business II',
    faculty: 'Management Sciences',
    creditUnits: 2
  },
  PHY101: {
    code: 'PHY101',
    title: 'General Physics I',
    faculty: 'Sciences',
    creditUnits: 2
  },
  PHY102: {
    code: 'PHY102',
    title: 'General Physics II',
    faculty: 'Sciences',
    // creditUnits is a placeholder: confirm against the department handbook before CGPA is relied on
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
    creditUnits: 2,
    // The CHM101 files also hold the CHM122 volumetric practical topic, so CHM101 lists its own topics explicitly.
    topics: ['mole-stoichiometry', 'gas-laws', 'atomic-structure', 'chemical-bonding', 'periodic-trends', 'group-chemistry', 'nuclear-chemistry', 'acids-bases', 'colligative-properties', 'chemical-equilibrium', 'redox-electrochemistry']
  },
  // UNIBEN General Chemistry I and II share the CHM101 content (Jozzy's General Chemistry Study Guide and
  // the CHM101 past-question bank), split by semester following the guide's chapter tags.
  CHM111: {
    code: 'CHM111',
    title: 'General Chemistry I',
    faculty: 'Sciences',
    creditUnits: 3,
    contentFrom: 'CHM101',
    topics: ['mole-stoichiometry', 'atomic-structure', 'chemical-bonding', 'gas-laws', 'periodic-trends', 'group-chemistry']
  },
  CHM122: {
    code: 'CHM122',
    title: 'General Chemistry II',
    faculty: 'Sciences',
    // UNIBEN lists CHM 122 as 3 units for B.Sc. Chemistry but 2 units for Industrial Chemistry. 3 is used
    // here; confirm against the student's department handbook before CGPA is relied on.
    creditUnits: 3,
    contentFrom: 'CHM101',
    topics: ['redox-electrochemistry', 'acids-bases', 'colligative-properties', 'chemical-equilibrium', 'nuclear-chemistry', 'volumetric-analysis-practical']
  },
  // CHM102 here is Organic Chemistry (Life Sciences, Engineering and Industrial Physics, 2 units). It has its own
  // content. The General Chemistry II topics (redox, acids and bases, colligative properties, equilibrium, nuclear
  // chemistry) now live under CHM122 only.
  CHM102: {
    code: 'CHM102',
    title: 'Organic Chemistry',
    faculty: 'Sciences',
    creditUnits: 2, // UNIBEN Kofa portal and Industrial Physics outline
  },
  // CHM113 organic chemistry practical (Chemistry department). Content: Jozzy's Practical Chemistry Study Guide.
  // Title and units are provisional: confirm against the department handbook.
  CHM113: {
    code: 'CHM113',
    title: 'Organic Chemistry Practical',
    faculty: 'Sciences',
    creditUnits: 1
  },
  CHM107: {
    code: 'CHM107',
    title: 'General Chemistry Practical I',
    faculty: 'Sciences',
    creditUnits: 1, // UNIBEN Kofa portal
  },
  CHM108: {
    code: 'CHM108',
    title: 'General Chemistry Practical II',
    faculty: 'Sciences',
    creditUnits: 1 // 1 unit, confirmed by the founder (the Engineering outline lists CHM108 at 1 unit)
  },
  MTH101: {
    code: 'MTH101',
    title: 'Elementary Mathematics I (Algebra and Trigonometry)',
    faculty: 'Sciences',
    creditUnits: 2, // UNIBEN Kofa portal
  },
  MTH103: {
    code: 'MTH103',
    title: 'Elementary Mathematics III (Vectors, Geometry and Dynamics)',
    faculty: 'Sciences',
    creditUnits: 2 // UNIBEN Industrial Mathematics and Industrial Physics 100L outlines
  },
  BOT101: {
    code: 'BOT101',
    title: 'Introduction to Plant Biology I',
    faculty: 'Sciences',
    // title is a placeholder; creditUnits intentionally not set yet
  },
  BIO101: {
    code: 'BIO101',
    title: 'General Biology I',
    faculty: 'Sciences',
    creditUnits: 2, // UNIBEN Kofa portal (Life Sciences)
  },
  BIO102: {
    code: 'BIO102',
    title: 'General Biology II',
    faculty: 'Sciences',
    creditUnits: 2,
  },
  ZOO101: {
    code: 'ZOO101',
    title: 'The Mammalian Body',
    faculty: 'Sciences',
    creditUnits: 2, // UNIBEN Kofa portal (Life Sciences); title "The Mammalian Body" is the portal's, the papers were headed Functional Zoology
  },
  COS101: {
    code: 'COS101',
    title: 'Introduction to Computing Sciences',
    faculty: 'Sciences',
    creditUnits: 3 // UNIBEN Kofa portal (Life Sciences). Content came from papers headed CSC 101/110/111
  },
  // Old code kept so accounts that already added CSC101 keep their progress; it is not listed in the catalog.
  CSC101: {
    code: 'CSC101',
    title: 'Introduction to Computing Sciences',
    faculty: 'Sciences',
    creditUnits: 3,
    contentFrom: 'COS101'
  },
  // Industrial Physics lists this as COS102 "Problem Solving" (2 units, core). Industrial Mathematics uses the same
  // code for a different course, "Introduction to Software Packages" (3 units, elective); that one has no content yet.
  COS102: {
    code: 'COS102',
    title: 'Problem Solving',
    faculty: 'Sciences',
    creditUnits: 2 // UNIBEN Industrial Physics 100L outline. Content came from papers headed CSC 102
  },
  // Old code kept so accounts that already added CSC102 keep their progress; it is not listed in the catalog.
  CSC102: {
    code: 'CSC102',
    title: 'Problem Solving',
    faculty: 'Sciences',
    creditUnits: 2,
    contentFrom: 'COS102'
  },
  STA112: {
    code: 'STA112',
    title: 'Introduction to Statistics and Probability',
    faculty: 'Sciences',
    creditUnits: 3 // UNIBEN Industrial Mathematics 100L outline. The practice papers were headed "Probability I"
  },
  // Engineering's name for the same syllabus (Industrial Mathematics calls it Introduction to Statistics and Probability).
  'STA112~ENG': {
    code: 'STA112~ENG',
    title: 'Probability I',
    faculty: 'Engineering',
    creditUnits: 3, // same load as STA112; confirm against the Engineering outline
    contentFrom: 'STA112'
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
  GST111: {
    code: 'GST111',
    title: 'Communication in English I',
    faculty: 'General Studies',
    contentFrom: 'GST101', // UNIBEN's older papers call this course GST 111 "Use of English and Library"; same syllabus as GST101
    creditUnits: 2 // UNIBEN Kofa portal
  },
  GST122: {
    code: 'GST122',
    title: 'Nigerian Peoples and Culture',
    faculty: 'General Studies',
    contentFrom: 'GST102' // UNIBEN's past papers (2013-2019) call this course GST 122; same syllabus as GST102; creditUnits intentionally not set yet
  },
  GST123: {
    code: 'GST123',
    title: 'History and Philosophy of Science and Technology',
    faculty: 'General Studies',
    // title and code are from the UNIBEN past papers and the UNIBEN course list; creditUnits intentionally not set yet
  },
  GST112: {
    code: 'GST112',
    title: 'Nigerian Peoples and Culture',
    faculty: 'General Studies',
    contentFrom: 'GST102', // same syllabus as GST102 (Actuarial Science code)
    creditUnits: 2 // UNIBEN Kofa portal
  },
  GST121: {
    code: 'GST121',
    title: 'Peace and Conflict Resolution',
    faculty: 'General Studies',
    // UNIBEN code (waeup.uniben.edu: GST121 Peace Studies and Conflicts Resolution); credit units not set yet
  },
  EDF101: {
    code: 'EDF101',
    title: 'History of Education',
    faculty: 'Education',
    // built from the student's easy summary note; course code and credit units are placeholders still to be confirmed
  },
  GST124: {
    code: 'GST124',
    title: 'Philosophy and Logic',
    faculty: 'General Studies',
    // PLACEHOLDER code GST124 (UNIBEN's real code for this course is not confirmed); credit units not set
  },
  MTH102: {
    code: 'MTH102',
    title: 'Elementary Mathematics II (Calculus)',
    faculty: 'Sciences',
    // built from the student's easy summary note ("100 Level Calculus"); course code and credit units are placeholders still to be confirmed,
    creditUnits: 2, // UNIBEN Kofa portal
  },
  [GET101.code]: {
    code: GET101.code,
    title: GET101.title,
    faculty: GET101.faculty,
    creditUnits: GET101.creditUnits,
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
const pick = (files, code, kind) => files[`./${contentCodeOf(code).toLowerCase()}_${kind}.json`]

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
      return { ...course, topics: course.topics.map((t) => ({ ...t, ...merge(byId[t.id], data) })) }
    })
    // a failed download is not remembered, so "Try again" really retries
    p.catch(() => cache[kind].delete(code))
    cache[kind].set(code, p)
  }
  return cache[kind].get(code)
}

/** Resolves to the course with `questions` on every topic (needsReview ones removed). */
export function loadCourseQuestions(code) {
  return loadKind('questions', questionFiles, code, (qt, data) => ({
    // comprehension questions share one reading passage, stored once in the file and attached here
    questions: qt
      ? qt.questions
          .filter((q) => !q.needsReview)
          .map((q) => (q.passageKey && data.passages?.[q.passageKey] ? { ...q, passage: data.passages[q.passageKey] } : q))
      : []
  }))
}

/** Resolves to the course with `notes` and `keyFormula` on every topic. */
export function loadCourseNotes(code) {
  return loadKind('notes', notesFiles, code, (nt) => ({ notes: nt?.notes || '', keyFormula: nt?.keyFormula }))
}
