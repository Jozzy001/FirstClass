import assert from 'node:assert'
const split = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return { days: Math.floor(t / 86400), hours: Math.floor((t % 86400) / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60 } }
const start = new Date('2027-03-15T08:00:00+01:00').getTime()
assert.equal(start, Date.UTC(2027, 2, 15, 7, 0, 0))
assert.deepEqual(split(start - new Date('2027-03-14T07:00:00Z').getTime()), { days: 1, hours: 0, minutes: 0, seconds: 0 })
assert.deepEqual(split(90061000), { days: 1, hours: 1, minutes: 1, seconds: 1 })
assert.deepEqual(split(-5), { days: 0, hours: 0, minutes: 0, seconds: 0 })
console.log('jamb countdown ok')
