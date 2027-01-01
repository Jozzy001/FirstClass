// How a Post-UTME student is doing, topic by topic and over time, built from the runs the app already saves.
// Pure functions: pass in the saved runs, get a report back. No screen code here, so it is easy to test.

const pct = (c, t) => (t ? Math.round((c / t) * 100) : 0)
const sum = (runs, k) => runs.reduce((s, r) => s + (r[k] || 0), 0)
const dayOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export const WEAK_BELOW = 50 // under this recent score a topic is weak
export const STRONG_FROM = 75 // from this score a topic is strong

/**
 * One topic. runs = every saved run for that topic, oldest first.
 * status: new (never tried) | early (fewer than 5 questions so far) | weak | building | strong
 */
export function topicReport(runs) {
  if (!runs.length) return { attempts: 0, answered: 0, status: 'new', first: null, recent: null, change: null, trend: null }
  const answered = sum(runs, 'total')
  const first = pct(runs[0].correct, runs[0].total)
  const last3 = runs.slice(-3)
  const recent = pct(sum(last3, 'correct'), sum(last3, 'total'))
  const change = runs.length >= 2 ? recent - first : null
  const trend = change === null ? null : change >= 10 ? 'up' : change <= -10 ? 'down' : 'flat'
  const status = answered < 5 ? 'early' : recent < WEAK_BELOW ? 'weak' : recent >= STRONG_FROM ? 'strong' : 'building'
  return { attempts: runs.length, answered, status, first, recent, change, trend }
}

/** Group runs by "COURSE::topic". */
export function groupRuns(allRuns, codes) {
  const want = new Set(codes)
  const by = {}
  for (const r of allRuns) if (want.has(r.courseCode)) (by[`${r.courseCode}::${r.topicId}`] ||= []).push(r)
  return by
}

/**
 * The whole picture for some subjects.
 * courses = [{ code, title, topics: [{ id, title }] }]
 * Returns { topics: [{ code, subject, topicId, title, ...topicReport }], weak, strong, untried, overall }
 */
export function buildReport(allRuns, courses) {
  const by = groupRuns(allRuns, courses.map((c) => c.code))
  const topics = []
  for (const c of courses) for (const t of c.topics) {
    topics.push({ code: c.code, subject: c.title, topicId: t.id, title: t.title, questionCount: t.questionCount, ...topicReport(by[`${c.code}::${t.id}`] || []) })
  }
  const mine = allRuns.filter((r) => by[`${r.courseCode}::${r.topicId}`])
  const weak = topics.filter((t) => t.status === 'weak').sort((a, b) => a.recent - b.recent)
  const strong = topics.filter((t) => t.status === 'strong').sort((a, b) => b.recent - a.recent)
  const untried = topics.filter((t) => t.status === 'new')
  return { topics, weak, strong, untried, overall: overallReport(mine) }
}

/** Accuracy over time across all runs given (oldest first). */
export function overallReport(runs) {
  const answered = sum(runs, 'total'), correct = sum(runs, 'correct')
  const k = Math.min(5, Math.floor(runs.length / 2))
  const start = k >= 2 ? pct(sum(runs.slice(0, k), 'correct'), sum(runs.slice(0, k), 'total')) : null
  const now = k >= 2 ? pct(sum(runs.slice(-k), 'correct'), sum(runs.slice(-k), 'total')) : null
  const days = {}
  for (const r of runs) { const d = (days[dayOf(r.takenAt)] ||= { day: dayOf(r.takenAt), correct: 0, total: 0 }); d.correct += r.correct; d.total += r.total }
  const series = Object.values(days).sort((a, b) => (a.day < b.day ? -1 : 1)).map((d) => ({ day: d.day, pct: pct(d.correct, d.total), answered: d.total })).slice(-14)
  return { sessions: runs.length, answered, accuracy: answered ? pct(correct, answered) : null, start, now, change: start === null ? null : now - start, daysPractised: Object.keys(days).length, series }
}

/** The next thing to work on: the weakest topic, else something not tried yet, else the shakiest "building" one. */
export function nextFocus(report) {
  if (report.weak.length) return { kind: 'weak', topic: report.weak[0] }
  const early = report.topics.filter((t) => t.status === 'early')
  if (early.length) return { kind: 'early', topic: early[0] }
  const building = report.topics.filter((t) => t.status === 'building').sort((a, b) => a.recent - b.recent)
  if (building.length) return { kind: 'building', topic: building[0] }
  if (report.untried.length) return { kind: 'new', topic: report.untried[0] }
  return null
}
