// JAMB-style mock exam: builds a paper from a blueprint, scores it per subject out of 100,
// and adds the subjects up to a UTME score out of 400 when four subjects are taken.
// Pure functions (no React, no storage) so they can be tested with plain node.

export const MOCK_SIZES = [
  { id: 'full', label: 'Full paper' },
  { id: 'half', label: 'Half paper' },
  { id: 'quick', label: 'Quick check' }
]
// English has 60 questions in the UTME and every other subject 40. Shorter papers keep the same shape.
const COUNTS = { JENG: { full: 60, half: 40, quick: 20 }, other: { full: 40, half: 25, quick: 15 } }
export function countFor(code, sizeId) {
  return (COUNTS[code] || COUNTS.other)[sizeId]
}
export const UTME_MINUTES = 120 // 180 questions in 2 hours
export const SECONDS_PER_QUESTION = 40 // 60 questions = 40 minutes, the JAMB pace (180 questions in 2 hours)

export function mockMinutes(count) {
  return Math.ceil((count * SECONDS_PER_QUESTION) / 60)
}

// What a Use of English paper looks like (shares of a 60-question paper). The novel share follows the
// reported 2027 split and should be checked against JAMB's official syllabus.
export const ENGLISH_BLUEPRINT = [
  { id: 'passages', label: 'Comprehension and cloze', share: 15, topics: ['eng-comprehension', 'eng-registers'], passages: true },
  { id: 'novel', label: 'Reading text', share: 10, topics: ['eng-wounds-to-wings'] },
  { id: 'oral', label: 'Oral forms', share: 10, topics: ['eng-vowels', 'eng-consonants', 'eng-word-stress', 'eng-emphatic-stress'] },
  { id: 'lexis', label: 'Lexis and structure', share: 25, rest: true }
]

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Split `total` across the blueprint in proportion to share, with whole numbers that add up. */
export function allocate(total, blueprint = ENGLISH_BLUEPRINT) {
  const sum = blueprint.reduce((s, b) => s + b.share, 0)
  const raw = blueprint.map((b) => (b.share / sum) * total)
  const out = raw.map(Math.floor)
  let left = total - out.reduce((s, n) => s + n, 0)
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0])
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k][1]] += 1
  return out
}

const isOfficial = (q) => q.source !== 'FOT classwork'

/** Official past questions first, then classwork, each group shuffled. */
function prefer(items) {
  return [...shuffle(items.filter(isOfficial)), ...shuffle(items.filter((q) => !isOfficial(q)))]
}

function flatten(course, ids) {
  const set = ids && new Set(ids)
  const out = []
  for (const t of course.topics) {
    if (set && !set.has(t.id)) continue
    for (const q of t.questions) out.push({ ...q, topicId: t.id, topicTitle: t.title })
  }
  return out
}

/** Whole passages kept together: pick passages, then up to `per` questions from each. */
function takePassages(items, want, per = 5) {
  const byPassage = new Map()
  for (const q of items) {
    if (!q.passageKey) continue
    if (!byPassage.has(q.passageKey)) byPassage.set(q.passageKey, [])
    byPassage.get(q.passageKey).push(q)
  }
  const groups = shuffle([...byPassage.values()].filter((g) => g.length >= 3))
  groups.sort((a, b) => Number(b.some(isOfficial)) - Number(a.some(isOfficial)) + (Math.random() - 0.5) * 0.01)
  const out = []
  for (const g of groups) {
    if (out.length >= want) break
    const take = Math.min(per, g.length, want - out.length)
    out.push(...g.slice(0, take))
  }
  return out
}

/** Builds a paper of `count` questions for Use of English. Option order is never shuffled. */
export function buildEnglishMock(course, count = 60) {
  const sizes = allocate(count)
  const used = new Set()
  const claimed = new Set(ENGLISH_BLUEPRINT.flatMap((b) => b.topics || []))
  const parts = []
  ENGLISH_BLUEPRINT.forEach((b, i) => {
    let pool = b.rest ? flatten(course).filter((q) => !claimed.has(q.topicId) && q.topicId !== 'eng-mixed') : flatten(course, b.topics)
    if (b.rest) pool = [...pool, ...flatten(course, ['eng-mixed'])]
    pool = pool.filter((q) => !used.has(q.id))
    let picked
    if (b.passages) picked = takePassages(pool, sizes[i])
    else picked = prefer(pool).slice(0, sizes[i])
    picked.forEach((q) => used.add(q.id))
    parts.push({ ...b, size: sizes[i], picked })
  })
  // Anything short (a thin pool) is topped up from the remaining unused lexis questions so the paper keeps its length.
  let short = count - parts.reduce((s, p) => s + p.picked.length, 0)
  if (short > 0) {
    const spare = prefer(flatten(course).filter((q) => !used.has(q.id) && !q.passageKey))
    const lexis = parts.find((p) => p.id === 'lexis')
    lexis.picked.push(...spare.slice(0, short))
  }
  // Section order like the real paper: passages first, then the reading text, then lexis, then oral forms.
  const order = ['passages', 'novel', 'lexis', 'oral']
  return order.flatMap((id) => {
    const p = parts.find((x) => x.id === id)
    const qs = id === 'passages' ? p.picked : shuffle(p.picked)
    return qs.map((q) => ({ ...q, section: p.label }))
  })
}

/** answers[i] = chosen option index or null. Returns the per-subject score out of 100 and the weak topics. */
export function scoreMock(questions, answers) {
  const total = questions.length
  let correct = 0
  const topics = {}
  const wrong = []
  questions.forEach((q, i) => {
    const t = (topics[q.topicId] ||= { topicId: q.topicId, topicTitle: q.topicTitle, correct: 0, total: 0 })
    t.total += 1
    if (answers[i] === q.correctIndex) {
      correct += 1
      t.correct += 1
    } else {
      wrong.push({ question: q, chosen: answers[i] ?? null })
    }
  })
  const score = total ? Math.round((correct / total) * 100) : 0
  const topicResults = Object.values(topics)
  const weak = topicResults
    .map((t) => ({ ...t, missed: t.total - t.correct }))
    .filter((t) => t.missed > 0)
    .sort((a, b) => b.missed - a.missed || a.correct / a.total - b.correct / b.total)
  return { total, correct, score, wrong, topicResults, weak }
}

/** UTME score out of 400: each of the four subjects counts for 100. Fewer than four subjects returns null. */
export function utmeTotal(subjectScores) {
  const v = Object.values(subjectScores)
  return v.length === 4 ? v.reduce((s, n) => s + n, 0) : null
}

export function bandFor(score100) {
  if (score100 >= 75) return { label: 'Excellent', hint: 'Competitive for most courses.' }
  if (score100 >= 60) return { label: 'Good', hint: 'A few weak topics are holding you back.' }
  if (score100 >= 45) return { label: 'Fair', hint: 'Work through the weak topics below, then retake.' }
  return { label: 'Needs work', hint: 'Start with the lessons for your weakest topics.' }
}

/** Any subject other than English: topics are sampled in proportion to their size, official past questions first. */
export function buildGenericMock(course, count) {
  const all = flatten(course).filter((q) => !q.passageKey)
  const used = new Set()
  const out = []
  // a few passage questions kept together, where the subject has passages (Biology, for example)
  const wantPassage = count >= 25 ? Math.min(5, Math.floor(count / 8)) : 0
  if (wantPassage) {
    const withPassage = takePassages(flatten(course), wantPassage, 5)
    withPassage.forEach((q) => { out.push(q); used.add(q.id) })
  }
  const topics = new Map()
  for (const q of all) {
    if (!topics.has(q.topicId)) topics.set(q.topicId, [])
    topics.get(q.topicId).push(q)
  }
  const ids = [...topics.keys()]
  const weights = ids.map((id) => Math.sqrt(topics.get(id).length))
  const left = count - out.length
  const wsum = weights.reduce((a, b) => a + b, 0)
  const raw = weights.map((w) => (w / wsum) * left)
  const take = raw.map(Math.floor)
  let rest = left - take.reduce((a, b) => a + b, 0)
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { take[i] += 1; rest -= 1 } })
  ids.forEach((id, i) => {
    prefer(topics.get(id)).slice(0, take[i]).forEach((q) => { out.push(q); used.add(q.id) })
  })
  if (out.length < count) {
    prefer(all.filter((q) => !used.has(q.id))).slice(0, count - out.length).forEach((q) => out.push(q))
  }
  const passages = out.filter((q) => q.passageKey)
  const rest2 = shuffle(out.filter((q) => !q.passageKey))
  return [...passages, ...rest2].map((q) => ({ ...q, section: '' }))
}

export function buildMock(code, course, count) {
  const qs = code === 'JENG' ? buildEnglishMock(course, count) : buildGenericMock(course, count)
  return qs.map((q) => ({ ...q, subject: code }))
}

/** Scores a paper of several subjects. Each subject counts for 100; four subjects make the UTME total out of 400. */
export function scoreUtme(questions, answers) {
  const codes = [...new Set(questions.map((q) => q.subject))]
  const perSubject = codes.map((code) => {
    const idx = questions.map((q, i) => i).filter((i) => questions[i].subject === code)
    const r = scoreMock(idx.map((i) => questions[i]), idx.map((i) => answers[i]))
    return { code, ...r, weak: r.weak.map((w) => ({ ...w, subject: code })) }
  })
  const total = perSubject.length === 4 ? perSubject.reduce((n, s) => n + s.score, 0) : null
  return { perSubject, total400: total }
}
