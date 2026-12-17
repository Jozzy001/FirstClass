// Department is collected for information only: it never changes which courses a student sees.
// Students may type any department, so nobody is ever missing theirs. The lists below are only suggestions
// that pop up while typing. Add a faculty's departments here as you confirm them (from the faculty's own site).
import { ENGINEERING_DEPARTMENTS } from './engineeringDepartments.js'

export const DEPARTMENT_SUGGESTIONS = {
  Engineering: ENGINEERING_DEPARTMENTS.map((d) => d.name),
  'Physical Sciences': ['Chemistry', 'Computer Science', 'Geology', 'Mathematics', 'Physics', 'Statistics', 'Industrial Mathematics', 'Industrial Physics'],
  'Life Sciences': [
    'Animal and Environmental Biology',
    'Biochemistry',
    'Microbiology',
    'Optometry',
    'Plant Biology and Biotechnology',
    'Environmental Management and Toxicology',
    'Science Laboratory Technology'
  ],
  'Management Sciences': ['Accounting', 'Actuarial Science']
}

export const MAX_DEPARTMENT_LENGTH = 80

/** Tidy what a student typed: collapse spaces, cap the length. Empty means "not given". */
export function cleanDepartment(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_DEPARTMENT_LENGTH)
}
