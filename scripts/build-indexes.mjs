// Builds src/data/generated/catalog.json: a SMALL index of every course's content that the app
// needs straight away (topic ids and titles, how many practice questions each topic has, and for
// each lesson its sections and exercise counts). The big files (lessons, questions, notes) are not
// part of the first download; they are loaded per course when a student opens them.
//
// You never need to run this by hand:
//   - `vite build` and `vite dev` run it automatically (see vite.config.js),
//   - `npm run build` / `npm run dev` also run it first.
// Adding a new course = drop src/data/<code>_notes.json, <code>_questions.json and (optionally)
// <code>_lessons.json, add the course to src/data/courseData.js, and the index updates itself.
// The generated file is committed so a fresh checkout works even before the first build.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = path.resolve(here, '../src/data')
export const OUT_FILE = path.join(DATA_DIR, 'generated', 'catalog.json')

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
  } catch (e) {
    throw new Error(`[catalog] Could not read src/data/${file}: ${e.message}`)
  }
}

export function buildCatalog() {
  const files = fs.readdirSync(DATA_DIR)
  const codes = new Set()
  for (const f of files) {
    const m = f.match(/^([a-z0-9]+)_(notes|questions|lessons)\.json$/i)
    if (m) codes.add(m[1].toUpperCase())
  }

  const catalog = {}
  for (const code of [...codes].sort()) {
    const lc = code.toLowerCase()
    const has = (kind) => files.includes(`${lc}_${kind}.json`)
    const check = (kind, data) => {
      if (data.courseCode && data.courseCode !== code) {
        throw new Error(`[catalog] src/data/${lc}_${kind}.json says courseCode "${data.courseCode}" but the file name says ${code}. Make them match.`)
      }
    }
    // A course needs notes (they define the topic list) and questions to be listed.
    if (!has('notes') || !has('questions')) {
      console.warn(`[catalog] ${code}: needs both ${lc}_notes.json and ${lc}_questions.json, skipped.`)
      continue
    }
    const notes = readJson(`${lc}_notes.json`)
    const questions = readJson(`${lc}_questions.json`)
    check('notes', notes)
    check('questions', questions)
    const qByTopic = Object.fromEntries(questions.topics.map((t) => [t.id, t]))

    // needsReview questions are held back everywhere in the app, so they are not counted
    const topics = notes.topics.map((t) => ({
      id: t.id,
      title: t.title,
      questionCount: (qByTopic[t.id]?.questions || []).filter((q) => !q.needsReview).length
    }))

    const lessons = {}
    if (has('lessons')) {
      const data = readJson(`${lc}_lessons.json`)
      check('lessons', data)
      for (const t of data.topics || []) {
        lessons[t.id] = t.sections.map((s) => ({ id: s.id, exerciseCount: (s.exercises || []).length }))
      }
    }
    catalog[code] = { topics, lessons }
  }
  return catalog
}

/** Writes the index only when it changed. Returns true if the file was updated. */
export function writeCatalog() {
  const catalog = buildCatalog()
  // one course per line keeps git diffs readable
  const text = '{\n' + Object.entries(catalog).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n'
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
  const old = fs.existsSync(OUT_FILE) ? fs.readFileSync(OUT_FILE, 'utf8') : ''
  if (old === text) return false
  fs.writeFileSync(OUT_FILE, text)
  return true
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const changed = writeCatalog()
  console.log(`[catalog] ${changed ? 'updated' : 'up to date'}: src/data/generated/catalog.json`)
}
