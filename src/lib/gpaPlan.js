// GPA planning on the Nigerian 5.0 scale.
export const GRADE_POINTS = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 }

/** rows: [{ units, grade }]. Rows without units or a grade are ignored. Returns { gpa, units } (gpa null when nothing counts). */
export function semesterGpa(rows) {
  let units = 0, points = 0
  for (const r of rows) {
    const u = Number(r.units)
    if (!(u > 0) || !(r.grade in GRADE_POINTS)) continue
    units += u
    points += u * GRADE_POINTS[r.grade]
  }
  return { gpa: units ? Math.round((points / units) * 100) / 100 : null, units }
}

/** The CGPA after a semester: old CGPA over unitsDone units, then a semester of unitsNew units at semGpa. */
export function projectedCgpa({ cgpa, unitsDone, semGpa, unitsNew }) {
  const total = unitsDone + unitsNew
  if (!(total > 0)) return null
  return Math.round(((cgpa * unitsDone + semGpa * unitsNew) / total) * 100) / 100
}

/**
 * The GPA a student must score over unitsNew units to reach the target CGPA.
 * Returns { needed, possible, already }: needed is clamped to 0..5 in the sense that
 * possible=false means even straight A's (5.0) are not enough, already=true means the target is met even with 0.
 */
export function requiredGpa({ cgpa, unitsDone, unitsNew, target }) {
  if (!(unitsNew > 0)) return null
  const raw = (target * (unitsDone + unitsNew) - cgpa * unitsDone) / unitsNew
  const needed = Math.round(raw * 100) / 100
  return { needed: Math.max(0, needed), possible: needed <= 5, already: needed <= 0 }
}

/** A plain description of a GPA, for telling a student what it takes. */
export function describeGpa(g) {
  if (g >= 4.5) return 'almost all A grades'
  if (g >= 3.5) return 'mostly A and B grades'
  if (g >= 2.5) return 'mostly B and C grades'
  if (g >= 1.5) return 'mostly C and D grades'
  return 'passing grades'
}
