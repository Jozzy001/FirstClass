import assert from 'node:assert/strict'
import { ALL_TEMPLATES, makeQuestion, generateSet, hasDrill, drillTopics } from './practiceGen.js'
let n = 0
for (const [code, tpls] of Object.entries(ALL_TEMPLATES)) for (const t of tpls) {
  let ok = 0
  for (let s = 1; s <= 120; s++) {
    const q = makeQuestion(code, t, s * 31 + 7); if (!q) continue
    ok++; n++
    assert.equal(q.options.length, 4, `${t.id}: needs 4 options`)
    assert.equal(new Set(q.options).size, 4, `${t.id}: duplicate options`)
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `${t.id}: bad key`)
    assert.ok(!/NaN|undefined|Infinity/.test(q.prompt + q.options.join() + q.explanation), `${t.id}: broken text`)
    assert.ok(q.explanation.length > 15, `${t.id}: needs a worked explanation`)
  }
  assert.ok(ok >= 60, `${t.id}: makes too few questions (${ok}/120)`)
}
for (const code of Object.keys(ALL_TEMPLATES)) for (const topic of drillTopics(code)) {
  assert.ok(hasDrill(code, topic))
  const set = generateSet(code, topic, 10, 42)
  assert.ok(set.length >= 8, `${code}/${topic}: a drill needs at least 8 different questions, got ${set.length}`)
  assert.equal(new Set(set.map((q) => q.prompt)).size, set.length, 'no repeated question in a set')
  assert.deepEqual(generateSet(code, topic, 10, 42).map((q) => q.id), set.map((q) => q.id), 'same seed gives the same set')
}
console.log('practiceGen ok (' + n + ' questions checked)')
