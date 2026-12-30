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

export const jambSubject = (code) => JAMB_SUBJECTS.find((s) => s.code === code)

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
export const subjectLook = (code) => SUBJECT_LOOK[code] || SUBJECT_LOOK.JENG
