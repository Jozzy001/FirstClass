// Every Post-UTME lesson link must point at a real JAMB lesson and a real Post-UTME topic.
import fs from 'node:fs'
import { LESSON_LINKS } from '../src/data/postUtmeLessonLinks.js'
const read = (f) => JSON.parse(fs.readFileSync(new URL('../src/data/' + f, import.meta.url)))
let bad = 0, n = 0
for (const [pc, map] of Object.entries(LESSON_LINKS)) {
  const jc = 'j' + pc.slice(1).toLowerCase()
  const lessons = new Set(read(jc + '_lessons.json').topics.map((t) => t.id))
  const topics = new Set(read(pc.toLowerCase() + '_questions.json').topics.map((t) => t.id))
  for (const [p, j] of Object.entries(map)) {
    n++
    if (!lessons.has(j)) { console.log('no JAMB lesson', pc, j); bad++ }
    if (!topics.has(p)) { console.log('no Post-UTME topic', pc, p); bad++ }
  }
}
console.log(bad ? `${bad} problems` : `lesson links ok (${n})`)
process.exit(bad ? 1 : 0)
