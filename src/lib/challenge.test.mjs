import assert from 'node:assert/strict'
import { pickQuestions, cleanSeed, cleanName, parseScore, compare, challengePath, shareMessage, whatsappUrl, newSeed, CHALLENGE_SIZE } from './challenge.js'

const qs = (n, off = 0) => Array.from({ length: n }, (_, i) => ({ prompt: `q${i + off}`, options: ['a', 'b'], correctIndex: 0 }))
const course = { code: 'CHM101', topics: [{ title: 'A', questions: qs(8) }, { title: 'B', questions: [...qs(8, 8), { prompt: 'bad', options: ['x'], correctIndex: 0 }, { prompt: 'bad2', options: ['x', 'y'] }] }] }

const a = pickQuestions(course, 'k7x2q1'), b = pickQuestions(course, 'k7x2q1'), c = pickQuestions(course, 'zzzzzz')
assert.equal(a.length, CHALLENGE_SIZE)
assert.deepEqual(a.map((q) => q.prompt), b.map((q) => q.prompt), 'same seed gives same questions')
assert.notDeepEqual(a.map((q) => q.prompt), c.map((q) => q.prompt), 'different seed gives different questions')
assert.equal(new Set(a.map((q) => q.prompt)).size, 10, 'no repeats')
assert.ok(!a.some((q) => q.prompt.startsWith('bad')), 'broken questions are skipped')
assert.equal(pickQuestions({ code: 'X', topics: [{ title: 't', questions: qs(4) }] }, 'abcd12').length, 4, 'small bank gives what it has')
assert.deepEqual(pickQuestions(course, '!!'), [])
assert.equal(cleanSeed('AbC123'), 'abc123'); assert.equal(cleanSeed('a b'), null); assert.equal(cleanSeed('abc'), null)
assert.match(newSeed(), /^[a-z0-9]{6}$/)
assert.equal(cleanName('  Ada <script>  Obi '), 'Ada script Obi'.slice(0, 20))
assert.equal(cleanName('Chidi'), 'Chidi'); assert.equal(cleanName('x'.repeat(50)).length, 20)
assert.equal(parseScore('8', 10), 8); assert.equal(parseScore('11', 10), null); assert.equal(parseScore('-1', 10), null); assert.equal(parseScore('abc', 10), null); assert.equal(parseScore(null, 10), null); assert.equal(parseScore('0', 10), 0)
assert.equal(compare(9, 7), 'win'); assert.equal(compare(5, 5), 'tie'); assert.equal(compare(3, 6), 'lose'); assert.equal(compare(3, null), 'none')
assert.equal(challengePath('CHM101', 'K7X2Q1', 'Ada', 8), '/challenge/CHM101/k7x2q1?from=Ada&score=8')
assert.equal(challengePath('CHM101', 'k7x2q1'), '/challenge/CHM101/k7x2q1')
const m = shareMessage({ name: 'Ada', label: 'CHM101', score: 8, total: 10, link: 'https://x/y' })
assert.equal(m, 'Ada scored 8/10 on CHM101 in an Alma Online challenge. Can you beat it? https://x/y')
assert.ok(whatsappUrl(m).startsWith('https://wa.me/?text=Ada%20scored'))
console.log('challenge ok')
