// Fails when a course in courseData.js lists a topic id (META.topics) that its source course does not have,
// or when a contentFrom source is missing. Run: node scripts/check-aliases.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const catalog = JSON.parse(fs.readFileSync(path.join(here, '../src/data/generated/catalog.json'), 'utf8'))
const src = fs.readFileSync(path.join(here, '../src/data/courseData.js'), 'utf8')
let bad = 0
const blocks = src.split(/\n  (?=[A-Z]{3}\d{3}: \{)/).slice(1)
for (const b of blocks) {
  const code = b.slice(0, 6)
  const from = b.match(/contentFrom: '(\w+)'/)?.[1]
  if (!from) continue
  const topics = catalog[from]?.topics?.map((t) => t.id)
  if (!topics) { console.error(`${code}: source course ${from} has no content`); bad++; continue }
  const list = b.match(/topics: \[([^\]]*)\]/)?.[1] || ''
  for (const id of list.match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || []) {
    if (!topics.includes(id)) { console.error(`${code}: topic "${id}" not in ${from}`); bad++ }
  }
}
console.log(bad ? `${bad} alias problem(s)` : 'aliases ok')
process.exit(bad ? 1 : 0)
