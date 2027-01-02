import assert from 'node:assert/strict'
import { squareCrop } from './photo.js'
assert.deepEqual(squareCrop(400, 300), { sx: 50, sy: 0, side: 300 })
assert.deepEqual(squareCrop(300, 400), { sx: 0, sy: 50, side: 300 })
assert.deepEqual(squareCrop(200, 200), { sx: 0, sy: 0, side: 200 })
console.log('photo ok')
