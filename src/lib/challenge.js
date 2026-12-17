// Friend challenges. A challenge is a link: course + a short seed (which picks the same 10 questions
// for everyone) + the sender's first name and score. Nothing is stored on a server, so there is nothing
// to set up and nothing to abuse. The friend plays the same 10 questions and sees who scored higher.
import { seededRandom, seededShuffle } from './gamify.js'

export const CHALLENGE_SIZE = 10

export function newSeed() {
  return Math.random().toString(36).slice(2, 8).padEnd(6, 'x')
}

export function cleanSeed(s) {
  return /^[a-z0-9]{4,12}$/i.test(String(s || '')) ? String(s).toLowerCase() : null
}

export function cleanName(s) {
  return String(s || '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20)
}

// A score in the link is only believed if it is a whole number from 0 to the number of questions.
export function parseScore(v, total) {
  if (v === null || v === undefined || !/^\d{1,2}$/.test(String(v))) return null
  const n = parseInt(v, 10)
  return n >= 0 && n <= total ? n : null
}

// The same course and seed always give the same questions in the same order.
export function pickQuestions(course, seed, n = CHALLENGE_SIZE) {
  if (!course || !cleanSeed(seed)) return []
  const pool = course.topics.flatMap((t) =>
    (t.questions || [])
      .filter((q) => Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.correctIndex))
      .map((q) => ({ ...q, topicTitle: t.title }))
  )
  return seededShuffle(pool, seededRandom(`${course.code}|${cleanSeed(seed)}`)).slice(0, n)
}

export function challengePath(code, seed, name, score) {
  const q = name && score !== null && score !== undefined ? `?from=${encodeURIComponent(cleanName(name))}&score=${score}` : ''
  return `/challenge/${encodeURIComponent(code)}/${cleanSeed(seed)}${q}`
}

export function compare(mine, theirs) {
  if (theirs === null || theirs === undefined) return 'none'
  return mine > theirs ? 'win' : mine < theirs ? 'lose' : 'tie'
}

export function shareMessage({ name, label, score, total, link, reply }) {
  const who = cleanName(name) || 'I'
  const head = who === 'I' ? `I scored ${score}/${total}` : `${who} scored ${score}/${total}`
  return `${head} on ${label} in an Alma Online challenge. ${reply ? 'Can you beat me back?' : 'Can you beat it?'} ${link}`
}

export function whatsappUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
