import assert from 'node:assert/strict'
import { rivalMessage, rememberOf, studyNudge } from './rivals.js'

const ada = { uid: 'a', name: 'Ada', xp: 540 }
const tunde = { uid: 't', name: 'Tunde', xp: 470 }

// someone who was behind is now ahead: "passed you"
let m = rivalMessage({ mine: 500, above: ada, below: tunde }, { belowUid: 'a' })
assert.equal(m.kind, 'passed'); assert.match(m.text, /Ada just passed you/); assert.equal(m.gap, 40)

// close rival ahead
m = rivalMessage({ mine: 500, above: ada, below: null }, null)
assert.equal(m.kind, 'gap'); assert.match(m.text, /40 XP ahead/)

// a close chaser behind
m = rivalMessage({ mine: 500, above: { uid: 'x', name: 'Big', xp: 9000 }, below: { uid: 't', name: 'Tunde', xp: 460 } }, null)
assert.equal(m.kind, 'chased'); assert.match(m.text, /Tunde is 40 XP behind/)

// first place
m = rivalMessage({ mine: 900, above: null, below: tunde }, null)
assert.equal(m.kind, 'lead')

// far ahead rival still gives a message
m = rivalMessage({ mine: 10, above: { uid: 'x', name: 'Big', xp: 9000 }, below: null }, null)
assert.equal(m.kind, 'gap')

assert.equal(rivalMessage(null, null), null)
assert.deepEqual(rememberOf({ mine: 5, above: ada, below: tunde }), { belowUid: 't', aboveUid: 'a', mine: 5 })
assert.equal(typeof studyNudge(new Date(), { exam: true }), 'string')
console.log('rivals ok')
