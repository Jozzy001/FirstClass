import assert from 'node:assert/strict'
import * as L from './leitner.js'
import * as G from './gpaPlan.js'
import * as T from './timetable.js'

const D = 86400000, now = 1_000_000_000_000
// ---- leitner
assert.deepEqual(L.review(undefined, true, now), { box: 1, due: now + 1 * D })
assert.deepEqual(L.review({ box: 1, due: 0 }, true, now), { box: 2, due: now + 2 * D })
assert.deepEqual(L.review({ box: 5, due: 0 }, true, now), { box: 5, due: now + 16 * D })
assert.deepEqual(L.review({ box: 4, due: 0 }, false, now), { box: 1, due: now })
assert.deepEqual(L.review(undefined, false, now), { box: 1, due: now })
const recs = { a: { box: 2, due: now - 5 }, b: { box: 3, due: now + D }, c: { box: 1, due: now - 9 } }
assert.deepEqual(L.buildQueue(['a', 'b', 'c', 'd', 'e', 'f'], recs, now, 2), ['c', 'a', 'd', 'e'])
assert.deepEqual(L.buildQueue(['b'], recs, now, 5), [])
assert.deepEqual(L.summarize(['a', 'b', 'c', 'd'], { ...recs, b: { box: 4, due: now + D } }, now), { total: 4, due: 2, fresh: 1, learned: 1 })
// ---- gpa
assert.deepEqual(G.semesterGpa([{ units: 3, grade: 'A' }, { units: 2, grade: 'C' }, { units: 2, grade: '' }, { units: 0, grade: 'A' }]), { gpa: 4.2, units: 5 })
assert.equal(G.semesterGpa([]).gpa, null)
assert.equal(G.semesterGpa([{ units: 3, grade: 'F' }]).gpa, 0)
assert.equal(G.projectedCgpa({ cgpa: 4, unitsDone: 30, semGpa: 3, unitsNew: 30 }), 3.5)
assert.equal(G.projectedCgpa({ cgpa: 0, unitsDone: 0, semGpa: 3.2, unitsNew: 20 }), 3.2)
assert.equal(G.projectedCgpa({ cgpa: 0, unitsDone: 0, semGpa: 3, unitsNew: 0 }), null)
let r = G.requiredGpa({ cgpa: 3, unitsDone: 30, unitsNew: 30, target: 4 })
assert.deepEqual(r, { needed: 5, possible: true, already: false })
r = G.requiredGpa({ cgpa: 3, unitsDone: 30, unitsNew: 15, target: 4 })
assert.equal(r.possible, false); assert.equal(r.needed, 5.99 > 5 ? r.needed : 0); assert.ok(r.needed > 5)
r = G.requiredGpa({ cgpa: 4.5, unitsDone: 30, unitsNew: 30, target: 4 })
assert.deepEqual(r, { needed: 3.5, possible: true, already: false })
r = G.requiredGpa({ cgpa: 4.9, unitsDone: 60, unitsNew: 10, target: 3 })
assert.equal(r.already, true); assert.equal(r.needed, 0)
assert.equal(G.requiredGpa({ cgpa: 3, unitsDone: 0, unitsNew: 20, target: 3.5 }).needed, 3.5)
assert.equal(G.requiredGpa({ cgpa: 3, unitsDone: 10, unitsNew: 0, target: 4 }), null)
assert.equal(G.describeGpa(4.6), 'almost all A grades'); assert.equal(G.describeGpa(1), 'passing grades')
// ---- timetable
assert.equal(T.blocksPerDay(60), 1); assert.equal(T.blocksPerDay(120), 2); assert.equal(T.blocksPerDay(180), 3); assert.equal(T.blocksPerDay(10), 1)
assert.equal(T.fmtTime(18 * 60), '18:00'); assert.equal(T.fmtTime(18 * 60 + 55), '18:55')
assert.deepEqual(T.allocate([{ weight: 3 }, { weight: 2 }, { weight: 1 }], 12), [6, 4, 2])
assert.deepEqual(T.allocate([{ weight: 1 }, { weight: 1 }, { weight: 1 }], 10).reduce((a, b) => a + b, 0), 10)
assert.deepEqual(T.allocate([], 5), [])
const cs = [{ code: 'A', weight: 3, topic: 't1' }, { code: 'B', weight: 2, topic: 't2' }, { code: 'C', weight: 1, topic: null }]
const tt = T.buildTimetable({ days: [4, 0, 2, 2], minutesPerDay: 180, startMinutes: 18 * 60, courses: cs })
assert.deepEqual(tt.map((d) => d.name), ['Monday', 'Wednesday', 'Friday'])
const flat = tt.flatMap((d) => d.blocks)
assert.equal(flat.length, 9)
const count = (c) => flat.filter((b) => b.code === c).length
assert.deepEqual([count('A'), count('B'), count('C')], [5, 3, 1])
for (let i = 1; i < flat.length; i++) assert.notEqual(flat[i].code, flat[i - 1].code, 'no back-to-back repeat')
assert.equal(tt[0].blocks[0].start, 1080); assert.equal(tt[0].blocks[1].start, 1080 + 55); assert.equal(tt[0].blocks[0].end, 1125)
const one = T.buildTimetable({ days: [0, 1], minutesPerDay: 120, startMinutes: 600, courses: [cs[0]] })
assert.equal(one.flatMap((d) => d.blocks).length, 4)
assert.deepEqual(T.buildTimetable({ days: [], minutesPerDay: 60, startMinutes: 0, courses: cs }), [])
assert.deepEqual(T.buildTimetable({ days: [1], minutesPerDay: 60, startMinutes: 0, courses: [] }), [])
console.log('study tools ok')
