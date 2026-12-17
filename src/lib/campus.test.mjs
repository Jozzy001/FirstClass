import assert from 'node:assert/strict'
import * as C from './campus.js'

assert.equal(C.effectiveLevel(null), 100)
assert.equal(C.effectiveLevel({}), 100)
assert.equal(C.effectiveLevel({ level: 200 }), 200)
assert.equal(C.effectiveLevel({ level: 250 }), 100)
assert.equal(C.nextLevel(100), 200)
assert.equal(C.nextLevel(500), 600)
assert.equal(C.nextLevel(600), null)

assert.equal(C.parseCgpa('3.456'), 3.46)
assert.equal(C.parseCgpa(' 4 '), 4)
assert.equal(C.parseCgpa('5.01'), null)
assert.equal(C.parseCgpa('-1'), null)
assert.equal(C.parseCgpa('abc'), null)
assert.equal(C.parseCgpa(''), null)
assert.equal(C.parseCgpa('0'), 0)

const D = 86400000, now = 1_000_000_000_000
assert.equal(C.cgpaReminderDue({ level: 100 }, 0, now), false)
assert.equal(C.cgpaReminderDue({}, 0, now), false)
assert.equal(C.cgpaReminderDue({ level: 200 }, 0, now), true)
assert.equal(C.cgpaReminderDue({ level: 200 }, now - 1 * D, now), false)
assert.equal(C.cgpaReminderDue({ level: 200 }, now - 3 * D, now), true)
assert.equal(C.cgpaReminderDue({ level: 200, cgpa: 3.2 }, 0, now), false)
assert.equal(C.cgpaReminderDue({ level: 300, cgpa: 0 }, 0, now), false)

let s = C.paceStatus({ paceId: 'steady', startedMs: now, doneFraction: 0, totalTopics: 70, nowMs: now })
assert.equal(s.weeks, 14); assert.equal(s.weekNo, 1); assert.equal(s.state, 'on-track'); assert.equal(s.topicsPerWeek, 5)
s = C.paceStatus({ paceId: 'steady', startedMs: now, doneFraction: 0.2, totalTopics: 70, nowMs: now + 7 * D })
assert.equal(s.state, 'ahead'); assert.equal(s.weekNo, 2)
s = C.paceStatus({ paceId: 'steady', startedMs: now, doneFraction: 0, totalTopics: 70, nowMs: now + 49 * D })
assert.equal(s.state, 'behind'); assert.equal(s.targetPct, 50)
s = C.paceStatus({ paceId: 'intensive', startedMs: now, doneFraction: 1, totalTopics: 8, nowMs: now + 100 * D })
assert.equal(s.state, 'finished'); assert.equal(s.weekNo, 8); assert.equal(s.targetPct, 100)
assert.equal(C.paceStatus({ paceId: 'nope', startedMs: now, doneFraction: 0 }), null)
assert.equal(C.paceStatus({ paceId: 'steady', startedMs: null, doneFraction: 0 }), null)

assert.equal(C.courseStage({ topicsTotal: 5, topicsPassed: 3, examScore: null }), 'learning')
assert.equal(C.courseStage({ topicsTotal: 5, topicsPassed: 5, examScore: null }), 'exam-ready')
assert.equal(C.courseStage({ topicsTotal: 5, topicsPassed: 5, examScore: 39 }), 'failed')
assert.equal(C.courseStage({ topicsTotal: 5, topicsPassed: 5, examScore: 40 }), 'passed')
assert.equal(C.courseStage({ topicsTotal: 0, topicsPassed: 0, examScore: null }), 'exam-ready')

let p = C.promotionStatus([])
assert.equal(p.eligible, false)
p = C.promotionStatus([{ code: 'A', hasContent: false, topicsTotal: 0, topicsPassed: 0, examScore: null }])
assert.equal(p.eligible, false); assert.equal(p.pending, 1)
p = C.promotionStatus([
  { code: 'A', hasContent: true, topicsTotal: 2, topicsPassed: 2, examScore: 71 },
  { code: 'B', hasContent: true, topicsTotal: 2, topicsPassed: 2, examScore: 40 },
  { code: 'C', hasContent: false, topicsTotal: 0, topicsPassed: 0, examScore: null }
])
assert.equal(p.eligible, true); assert.equal(p.pending, 1); assert.equal(p.passed, 2)
p = C.promotionStatus([
  { code: 'A', hasContent: true, topicsTotal: 2, topicsPassed: 2, examScore: 71 },
  { code: 'B', hasContent: true, topicsTotal: 2, topicsPassed: 2, examScore: 10 },
  { code: 'D', hasContent: true, topicsTotal: 2, topicsPassed: 2, examScore: null }
])
assert.equal(p.eligible, false); assert.deepEqual(p.examReady, ['B', 'D'])
console.log('campus ok')
