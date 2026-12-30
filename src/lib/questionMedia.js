// Optional images in questions.
//   question.image   string  file name (or path) under public/figures/mth103q/
//   question.imageAlt string  optional alt text
//   options[i]       string | { text?, image?, alt? }
// Old questions (plain string options) are untouched: everything goes through
// normOption(), which turns either shape into { text, image, alt }.

const FIG_DIR = 'figures/mth103q/'

export function figureUrl(file) {
  if (!file) return ''
  const base = import.meta.env.BASE_URL || '/'
  // JAMB banks (jmth-, jphy-, jchm- ...) keep their images directly in figures/
  const path = file.includes('/') ? file : (/^j[a-z]{2,3}-/.test(file) ? 'figures/' + file : FIG_DIR + file)
  return base + path.replace(/^\/+/, '')
}

export function normOption(opt) {
  if (opt && typeof opt === 'object') return { text: opt.text || '', image: opt.image || '', alt: opt.alt || '' }
  return { text: opt == null ? '' : String(opt), image: '', alt: '' }
}

/** Plain-text form of an option (for aria labels, logs, search). */
export function optionText(opt) {
  const o = normOption(opt)
  return o.text || (o.image ? '(diagram)' : '')
}
