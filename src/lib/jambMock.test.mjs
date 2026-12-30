import assert from 'node:assert/strict'
import fs from 'node:fs'
import { buildMock, scoreUtme, countFor, buildGenericMock, allocate, buildEnglishMock, scoreMock, utmeTotal, mockMinutes, ENGLISH_BLUEPRINT } from './jambMock.js'

const data = JSON.parse(fs.readFileSync(new URL('../data/jeng_questions.json', import.meta.url)))
const passages = data.passages

assert.deepEqual(allocate(60), [15, 10, 10, 25])
for (const n of [20, 40, 60, 37]) assert.equal(allocate(n).reduce((s, x) => s + x, 0), n)
assert.equal(mockMinutes(60), 40)
assert.equal(mockMinutes(20), 14)

for (const n of [60, 40, 20]) {
  for (let run = 0; run < 15; run++) {
    const qs = buildEnglishMock(data, n)
    assert.equal(qs.length, n, `size ${n}`)
    assert.equal(new Set(qs.map((q) => q.id)).size, n, 'no duplicate questions')
    for (const q of qs) {
      assert.ok(q.options.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.options.length)
      if (q.passageKey) assert.ok(passages[q.passageKey], 'passage exists')
    }
    if (n === 60) {
      // passage questions stay together and come first
      const firstNon = qs.findIndex((q) => !q.passageKey)
      assert.ok(qs.slice(0, firstNon).every((q) => q.passageKey))
      assert.equal(qs.filter((q) => q.topicId === 'eng-wounds-to-wings').length, 10)
      assert.equal(qs.filter((q) => ['eng-vowels','eng-consonants','eng-word-stress','eng-emphatic-stress'].includes(q.topicId)).length, 10)
    }
  }
}

const qs = buildEnglishMock(data, 20)
const all = scoreMock(qs, qs.map((q) => q.correctIndex))
assert.equal(all.score, 100); assert.equal(all.wrong.length, 0)
const none = scoreMock(qs, qs.map(() => null))
assert.equal(none.score, 0); assert.equal(none.wrong.length, 20); assert.ok(none.weak.length > 0)
const half = scoreMock(qs, qs.map((q, i) => (i % 2 ? q.correctIndex : null)))
assert.equal(half.score, 50)
assert.equal(utmeTotal({ JENG: 70 }), null)
assert.equal(utmeTotal({ a: 70, b: 60, c: 80, d: 50 }), 260)

// other subjects and the 400 scale
for (const code of ['jmth','jbio','jchm','jphy','jeco','jgov','jlit','jcrs','jacc','jcom']) {
  const d = JSON.parse(fs.readFileSync(new URL(`../data/${code}_questions.json`, import.meta.url)))
  for (const size of ['full','half','quick']) {
    const n = countFor(code.toUpperCase(), size)
    const m = buildMock(code.toUpperCase(), d, n)
    assert.equal(m.length, n, code + ' ' + size)
    assert.equal(new Set(m.map((q) => q.id)).size, n, code + ' unique')
    assert.ok(m.every((q) => q.subject === code.toUpperCase() && q.correctIndex < q.options.length))
  }
}
const four = [buildMock('JENG', data, 60)]
for (const c of ['jmth','jbio','jphy']) four.push(buildMock(c.toUpperCase(), JSON.parse(fs.readFileSync(new URL(`../data/${c}_questions.json`, import.meta.url))), 40))
const paper = four.flat(); assert.equal(paper.length, 180)
const perfect = scoreUtme(paper, paper.map((q) => q.correctIndex)); assert.equal(perfect.total400, 400)
const blank = scoreUtme(paper, paper.map(() => null)); assert.equal(blank.total400, 0)
const three = scoreUtme(paper.slice(0, 140), paper.slice(0, 140).map((q) => q.correctIndex)); assert.equal(three.total400, null)
console.log('jambMock ok')
