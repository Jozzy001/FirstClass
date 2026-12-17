// Programmes (departments) for the course picker.
//
// UNIBEN departments often use different course codes, titles, credit loads and semesters for what is
// really the same course. A programme is one department's own 100 level list. The student picks theirs once
// and sees exactly that list. Content is shared underneath: an entry's `code` points at the course content
// (see courseData.js, which also has aliases such as GST111 -> GST101), so notes are written once.
//
// To add a department: add one programme below with its list. Nothing else in the app needs to change.
// A faculty with no programme here simply shows the full course list, exactly as before.
//
// Entry: [code, semester (1 or 2), status ('C' core, 'E' elective), overrides?]
//   overrides.title  this department's own wording of the title
//   overrides.units  this department's own credit load (used for CGPA)
//   overrides.id     only when the SAME code is a DIFFERENT course in this department (see COS102)
// Source of each list is noted on the programme. Entries with no units yet use the shared course data.

// Department picking is switched OFF for now: every student gets one pool of courses and ticks the ones that
// concern them. Turn it on (true) once every department of a faculty is listed below, so no student is ever
// missing their own department. The lists below are kept ready for that day.
export const PROGRAMMES_ENABLED = false

const C = 'C'
const E = 'E'

export const PROGRAMMES = [
  {
    id: 'life-sciences',
    faculty: 'Life Sciences',
    name: 'Life Sciences',
    note: 'Course Registration list, 20 courses, 35 units (Kofa portal)',
    courses: [
      ['BIO101', 1, C], ['BIO107', 1, C], ['CHM101', 1, C], ['CHM107', 1, C], ['COS101', 1, C], ['GST111', 1, C],
      ['GST112', 1, C, { title: 'Nigeria People and Culture' }], ['MTH101', 1, C], ['PHY101', 1, C], ['PHY107', 1, C], ['ZOO101', 1, C],
      ['BIO102', 2, C], ['BIO108', 2, C], ['CHM102', 2, C], ['CHM108', 2, C, { units: 1 }], ['MTH102', 2, C], ['PHY102', 2, C],
      ['PHY108', 2, C], ['ZOO102', 2, C], ['BOT102', 2, E]
    ]
  },
  {
    id: 'industrial-mathematics',
    faculty: 'Physical Sciences',
    name: 'Industrial Mathematics',
    note: 'UNIBEN 100 level outline: 18 courses',
    courses: [
      ['GST111', 1, C], ['GST112', 1, C], ['MTH101', 1, C], ['MTH103', 1, C, { title: 'Elementary Mathematics III' }],
      ['COS101', 1, C, { title: 'Introduction to Computer Science' }], ['STA112', 1, C], ['PHY101', 1, E], ['PHY103', 1, E],
      ['ECO101', 1, C], ['AMS101', 1, E], ['BUA101', 1, E],
      ['MTH102', 2, C], ['MTH104', 2, C],
      // Same code as Industrial Physics' COS102 but a different course (3 units, elective), so it gets its own id.
      ['COS102', 2, E, { id: 'COS102~IMT', title: 'Introduction to Software Packages', units: 3 }],
      ['ECO102', 2, C], ['AMS104', 2, E], ['BUA102', 2, E], ['IMT101', 2, E]
    ]
  },
  {
    id: 'industrial-physics',
    faculty: 'Physical Sciences',
    name: 'Industrial Physics',
    note: 'UNIBEN 100 level outline: 20 courses (the printed 2nd semester total, 16, is 2 more than its rows add up to)',
    courses: [
      ['GST111', 1, C], ['GST112', 1, C, { title: 'Nigeria People and Culture' }], ['COS101', 1, C, { title: 'Introduction to Computing' }],
      ['MTH101', 1, C], ['MTH102', 1, C], ['PHY101', 1, C, { title: 'General Physics I (Mechanics)' }],
      ['PHY103', 1, C, { title: 'General Physics III (Behavior of Matter)' }],
      ['PHY104', 1, C, { title: 'General Physics IV (Vibration, Waves and Optics)' }], ['PHY107', 1, C], ['CHM101', 1, C], ['CHM107', 1, C],
      ['COS102', 1, C],
      ['PHY102', 2, C, { title: 'General Physics II (Electricity and Magnetism)' }], ['CHM108', 2, C, { units: 1 }], ['STA121', 2, E], ['STA122', 2, E],
      ['CHM102', 2, C], ['PHY108', 2, C], ['PHY106', 2, C], ['MTH103', 2, C]
    ]
  },
  {
    id: 'accounting',
    faculty: 'Management Sciences',
    name: 'Accounting',
    note: 'Faculty prospectus: 14 courses, 32 units',
    courses: [
      ['GST111', 1, C], ['GST112', 1, C], ['AMS101', 1, C], ['AMS102', 1, C], ['ACC101', 1, C], ['BUA101', 1, C], ['ECO101', 1, C],
      ['AMS103', 2, C], ['AMS104', 2, C], ['ACC102', 2, C], ['ACC104', 2, C], ['BUA102', 2, C], ['ECO102', 2, C], ['FIN101', 2, C]
    ]
  },
  {
    id: 'actuarial-science',
    faculty: 'Management Sciences',
    name: 'Actuarial Science',
    note: 'Course list sent by you: 15 courses',
    courses: [
      ['GST111', 1, C], ['GST112', 1, C], ['AMS101', 1, C], ['AMS102', 1, C], ['ACC101', 1, C], ['ECO101', 1, C], ['FIN103', 1, C], ['ACS104', 1, C],
      ['AMS103', 2, C], ['AMS104', 2, C], ['ACC102', 2, C], ['ECO102', 2, C], ['FIN101', 2, C], ['ACS101', 2, C], ['ACS102', 2, C]
    ]
  },
  {
    id: 'engineering-100',
    faculty: 'Engineering',
    name: 'Engineering, 100 level (general courses)',
    note: 'General courses every engineering department takes (from the Electrical and Electronic Engineering outline). Practicals, drawing and departmental courses are deliberately left out.',
    courses: [
      ['GST111', 1, C], ['GST112', 1, C], ['CHM101', 1, C], ['PHY101', 1, C, { title: 'General Physics I (Mechanics)' }],
      ['PHY103', 1, C, { title: 'General Physics III (Behaviour of Matter)' }],
      ['PHY104', 1, C, { title: 'General Physics IV (Waves, Vibration and Optics)' }],
      ['MTH101', 1, C], ['MTH102', 1, C], ['GET101', 1, C], ['STA112', 1, C, { id: 'STA112~ENG', title: 'Probability I', units: 3 }],
      ['CHM102', 2, C], ['PHY102', 2, C, { title: 'General Physics II (Electricity and Magnetism)' }], ['MTH103', 2, C],
      // Engineering's own MTH104 (Elementary Mathematics IV); Industrial Mathematics has a different MTH104.
      ['MTH104', 2, C, { id: 'MTH104~ENG', title: 'Elementary Mathematics IV', units: 2 }]
    ]
  }
]

/** Programmes offered for a faculty (empty when we have none yet: the picker is then skipped). */
export function programmesFor(faculty) {
  if (!PROGRAMMES_ENABLED) return []
  return PROGRAMMES.filter((p) => p.faculty === faculty)
}

export function getProgramme(id) {
  if (!PROGRAMMES_ENABLED) return null
  return PROGRAMMES.find((p) => p.id === id) || null
}

/** Normalise an entry to { id, code, sem, status, title?, units? }. */
export function entryOf(raw) {
  const [code, sem, status, o = {}] = raw
  return { id: o.id || code, code, sem, status, title: o.title, units: o.units }
}

/** The programme's own entry for a course id (null when the student has no programme or it is not on the list). */
export function programmeEntry(programmeId, courseId) {
  const p = getProgramme(programmeId)
  if (!p) return null
  const hit = p.courses.map(entryOf).find((e) => e.id === courseId)
  return hit || null
}
