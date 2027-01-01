import assert from 'node:assert/strict'
import { topicReport, buildReport, overallReport, nextFocus } from './postUtmeProgress.js'
const run = (code, topicId, correct, total, day) => ({ courseCode: code, topicId, correct, total, takenAt: `2027-01-${String(day).padStart(2, '0')}T10:00:00Z` })

assert.equal(topicReport([]).status, 'new')
assert.equal(topicReport([run('PMTH', 'a', 2, 3, 1)]).status, 'early')
const imp = topicReport([run('PMTH', 'a', 3, 10, 1), run('PMTH', 'a', 5, 10, 2), run('PMTH', 'a', 8, 10, 3)])
assert.equal(imp.first, 30); assert.equal(imp.recent, 53); assert.equal(imp.change, 23); assert.equal(imp.trend, 'up'); assert.equal(imp.status, 'building')
assert.equal(topicReport([run('PMTH', 'a', 2, 10, 1), run('PMTH', 'a', 3, 10, 2)]).status, 'weak')
assert.equal(topicReport([run('PMTH', 'a', 8, 10, 1), run('PMTH', 'a', 9, 10, 2)]).status, 'strong')
assert.equal(topicReport([run('PMTH', 'a', 8, 10, 1), run('PMTH', 'a', 3, 10, 2), run('PMTH', 'a', 2, 10, 3)]).trend, 'down')

const courses = [{ code: 'PMTH', title: 'Maths', topics: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }] }]
const runs = [run('PMTH', 'a', 2, 10, 1), run('PMTH', 'b', 9, 10, 1), run('PMTH', 'a', 3, 10, 2), run('PMTH', 'b', 8, 10, 2), run('PMTH', 'zzz', 1, 1, 2), run('OTHER', 'a', 0, 10, 2)]
const rep = buildReport(runs, courses)
assert.equal(rep.weak.length, 1); assert.equal(rep.weak[0].topicId, 'a')
assert.equal(rep.strong[0].topicId, 'b'); assert.equal(rep.untried[0].topicId, 'c')
assert.equal(nextFocus(rep).topic.topicId, 'a')
assert.equal(rep.overall.sessions, 5, 'runs for topics outside the chosen subjects (and other subjects) do not count... except unknown topics of this subject')
const o = overallReport([run('PMTH', 'a', 2, 10, 1), run('PMTH', 'a', 2, 10, 2), run('PMTH', 'a', 6, 10, 3), run('PMTH', 'a', 8, 10, 4)])
assert.equal(o.start, 20); assert.equal(o.now, 70); assert.equal(o.change, 50); assert.equal(o.series.length, 4)
assert.equal(overallReport([run('PMTH', 'a', 2, 10, 1)]).change, null, 'one session is too early to show a change')
console.log('postUtmeProgress ok')
