// The JAMB / Post-UTME subjects, in the order shown on the /jamb page.
export const JAMB_SUBJECTS = [
  { code: 'JENG', name: 'Use of English', note: 'Compulsory for every candidate' },
  { code: 'JMTH', name: 'Mathematics' },
  { code: 'JBIO', name: 'Biology' },
  { code: 'JCHM', name: 'Chemistry' },
  { code: 'JPHY', name: 'Physics' },
  { code: 'JECO', name: 'Economics' },
  { code: 'JGOV', name: 'Government' },
  { code: 'JLIT', name: 'Literature in English' },
  { code: 'JCRS', name: 'Christian Religious Studies' },
  { code: 'JACC', name: 'Principles of Accounts' },
  { code: 'JCOM', name: 'Commerce' },
]

// Post-UTME subjects. They are not tied to one school: students pick the faculty they are applying to
// and see the subjects that faculty usually tests. Past questions only, no lessons yet.
export const POSTUTME_SUBJECTS = [
  { code: 'PENG', name: 'Use of English' },
  { code: 'PMTH', name: 'Mathematics' },
  { code: 'PPHY', name: 'Physics' },
  { code: 'PCHM', name: 'Chemistry' },
  { code: 'PBIO', name: 'Biology' },
  { code: 'PECO', name: 'Economics' },
  { code: 'PGOV', name: 'Government' },
  { code: 'PCOM', name: 'Commerce' },
  { code: 'PLIT', name: 'Literature in English' },
  { code: 'PCRS', name: 'Christian Religious Studies' },
  { code: 'PIRK', name: 'Islamic Religious Knowledge' },
  { code: 'PVAR', name: 'Visual Arts' },
  { code: 'PCUR', name: 'Current Affairs' },
]

export const POSTUTME_FACULTIES = [
  { id: 'eng', icon: '⚙️', name: 'Engineering and Physical Sciences', desc: 'Engineering, Physics, Computer Science, Mathematics', subjects: ['PENG', 'PMTH', 'PPHY', 'PCHM', 'PCUR'] },
  { id: 'life', icon: '🔬', name: 'Life Sciences and Medicine', desc: 'Medicine, Pharmacy, Biochemistry, Biology', subjects: ['PENG', 'PCHM', 'PPHY', 'PBIO', 'PMTH', 'PCUR'] },
  { id: 'mgt', icon: '📊', name: 'Management and Social Sciences', desc: 'Economics, Accounting, Business, Sociology, Political Science', subjects: ['PENG', 'PMTH', 'PECO', 'PGOV', 'PCOM', 'PCUR'] },
  { id: 'arts', icon: '🎭', name: 'Arts, Law and Humanities', desc: 'Law, Literature, History, Philosophy, Religious Studies', subjects: ['PENG', 'PLIT', 'PGOV', 'PCRS', 'PIRK', 'PVAR', 'PCUR'] }
]
export const isPostUtmeCode = (code) => /^P[A-Z]{3}$/.test(String(code)) && POSTUTME_SUBJECTS.some((s) => s.code === code)

export const jambSubject = (code) => JAMB_SUBJECTS.find((s) => s.code === code) || POSTUTME_SUBJECTS.find((s) => s.code === code)

// Colour and icon for each subject card, so the hub is quick to scan.
export const SUBJECT_LOOK = {
  JENG: { icon: '📝', from: '#5B3DF5', to: '#8B5CFF' },
  JMTH: { icon: '➗', from: '#0EA5E9', to: '#38BDF8' },
  JBIO: { icon: '🧬', from: '#10B981', to: '#34D399' },
  JCHM: { icon: '🧪', from: '#F59E0B', to: '#FBBF24' },
  JPHY: { icon: '⚡', from: '#EF4444', to: '#FB7185' },
  JECO: { icon: '📈', from: '#14B8A6', to: '#2DD4BF' },
  JGOV: { icon: '🏛️', from: '#6366F1', to: '#818CF8' },
  JLIT: { icon: '📚', from: '#EC4899', to: '#F472B6' },
  JCRS: { icon: '✝️', from: '#A855F7', to: '#C084FC' },
  JACC: { icon: '🧾', from: '#F97316', to: '#FB923C' },
  JCOM: { icon: '🛒', from: '#0D9488', to: '#2DD4BF' },
}
const ALIAS = { PENG: 'JENG', PMTH: 'JMTH', PBIO: 'JBIO', PCHM: 'JCHM', PPHY: 'JPHY', PECO: 'JECO', PGOV: 'JGOV', PLIT: 'JLIT', PCRS: 'JCRS', PCOM: 'JCOM' }
SUBJECT_LOOK.PIRK = { icon: '☪️', from: '#059669', to: '#34D399' }
SUBJECT_LOOK.PVAR = { icon: '🎨', from: '#DB2777', to: '#F472B6' }
SUBJECT_LOOK.PCUR = { icon: '📰', from: '#2563EB', to: '#60A5FA' }
export const subjectLook = (code) => SUBJECT_LOOK[code] || SUBJECT_LOOK[ALIAS[code]] || SUBJECT_LOOK.JENG
