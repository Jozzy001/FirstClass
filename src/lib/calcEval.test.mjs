import assert from 'node:assert/strict'
// the calculator file is JSX, so pull the pure function out of its source for a plain-node test
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../components/MiniCalc.jsx', import.meta.url), 'utf8')
const body = src.slice(src.indexOf('export function calcEval'), src.indexOf('const KEYS')).replace('export function', 'function')
const calcEval = new Function(body + '; return calcEval')()
assert.equal(calcEval('2+3×4'), 14)
assert.equal(calcEval('(2+3)×4'), 20)
assert.equal(calcEval('10÷4'), 2.5)
assert.equal(calcEval('0.1+0.2'), 0.3)
assert.equal(calcEval('−3+5'), 2)
assert.equal(calcEval('1÷0'), null)
assert.equal(calcEval('2+'), null)
assert.equal(calcEval('(2'), null)
assert.equal(calcEval('22÷7×7'), 22)
console.log('calc eval ok')
