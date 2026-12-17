import assert from 'node:assert/strict'
import { evaluate, formatNumber } from './calc.js'
import { convert, CATEGORIES } from './units.js'
import { solveQuadratic, solveLinear } from './solver.js'
const ev = (s, o) => evaluate(s, o).value
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`)
// ---- calculator
assert.equal(ev('2+3*4'), 14); assert.equal(ev('(2+3)*4'), 20); assert.equal(ev('2^3^2'), 512); assert.equal(ev('-2^2'), -4)
assert.equal(ev('10/4'), 2.5); assert.equal(ev('7%'), 0.07); assert.equal(ev('5!'), 120); assert.equal(ev('0!'), 1)
near(ev('sin(30)'), 0.5); near(ev('sin(pi/6)', { mode: 'rad' }), 0.5); near(ev('cos(60)'), 0.5); near(ev('tan(45)'), 1)
near(ev('asin(0.5)'), 30); near(ev('atan(1)', { mode: 'rad' }), Math.PI / 4)
near(ev('ln(e)'), 1); near(ev('log(1000)'), 3); assert.equal(ev('sqrt(144)'), 12); assert.equal(ev('cbrt(27)'), 3); assert.equal(ev('√9'), 3)
assert.equal(ev('2pi'), 2 * Math.PI); assert.equal(ev('2(3+4)'), 14); assert.equal(ev('(1+1)(2+2)'), 8)
assert.equal(ev('ans*2', { ans: 21 }), 42); assert.equal(ev('1.5e3+1'), 1501); assert.equal(ev('3×4÷2'), 6)
assert.equal(ev('sin 90'), 1)
assert.equal(ev('2e3'), 2000)          // typed scientific notation
near(ev('2 e 3'), 6 * Math.E)  // a spaced e is Euler's number: 2 x e x 3
near(ev('2 pi'), 2 * Math.PI); near(ev('3 ans', { ans: 4 }), 12)
near(ev('exp(1)'), Math.E); assert.equal(ev('abs(-7)'), 7)
for (const bad of ['', '2+', '(2', '2)', '2**', 'foo(2)', '1/0', 'sqrt(-1)', '(-8)^0.5', '2 $ 3', '171!', '2.5!', 'ln(0)', 'log(-1)', 'alert(1)', 'constructor']) {
  assert.ok(evaluate(bad).error, `should reject: ${JSON.stringify(bad)}`)
}
assert.equal(formatNumber(0.1 + 0.2), '0.3'); assert.equal(formatNumber(1 / 3), '0.3333333333'); assert.equal(formatNumber(1e15), '1e15'); assert.equal(formatNumber(0), '0')
assert.equal(formatNumber(1.5e-8), '1.5e-8'); assert.equal(formatNumber(-12.5), '-12.5')
// ---- units
near(convert('Length', 1, 'ft', 'm'), 0.3048); near(convert('Length', 1, 'mile', 'km'), 1.609344); near(convert('Length', 12, 'inch', 'ft'), 1)
near(convert('Mass', 1, 'lb', 'kg'), 0.45359237); near(convert('Pressure', 1, 'atm', 'kPa'), 101.325); near(convert('Pressure', 1, 'atm', 'mmHg'), 760, 1e-3)
near(convert('Pressure', 14.6959, 'psi', 'atm'), 1, 1e-4); near(convert('Energy', 1, 'kWh', 'MJ' in CATEGORIES.Energy.units ? 'MJ' : 'kJ'), 3600)
near(convert('Energy', 1, 'cal', 'J'), 4.184); near(convert('Power', 1, 'hp (mechanical)', 'kW'), 0.74569987, 1e-7)
near(convert('Temperature', 0, '°C', 'K'), 273.15); near(convert('Temperature', 32, '°F', '°C'), 0); near(convert('Temperature', 100, '°C', '°F'), 212); near(convert('Temperature', -40, '°C', '°F'), -40)
near(convert('Temperature', 300, 'K', '°C'), 26.85)
near(convert('Speed', 36, 'km/h', 'm/s'), 10); near(convert('Volume', 1, 'm³', 'L'), 1000); near(convert('Angle', 180, 'degree', 'rad'), Math.PI)
near(convert('Force', 1, 'kgf', 'N'), 9.80665); near(convert('Time', 1, 'day', 'hour'), 24); near(convert('Area', 1, 'hectare', 'm²'), 10000)
assert.equal(convert('Length', NaN, 'm', 'ft'), null); assert.equal(convert('Length', 1, 'm', 'kg'), null); assert.equal(convert('Nope', 1, 'm', 'm'), null)
for (const [name, c] of Object.entries(CATEGORIES)) for (const u of Object.keys(c.units)) near(convert(name, 5, u, u), 5, 1e-9)
// ---- solver
let q = solveQuadratic(1, -3, 2); assert.equal(q.kind, 'two'); assert.deepEqual(q.roots, [1, 2])
q = solveQuadratic(1, 2, 1); assert.equal(q.kind, 'one'); assert.deepEqual(q.roots, [-1])
q = solveQuadratic(1, 0, 1); assert.equal(q.kind, 'complex'); assert.equal(q.roots[0].re, 0); assert.equal(q.roots[0].im, 1); assert.equal(q.roots[1].im, -1)
q = solveQuadratic(0, 2, -4); assert.equal(q.kind, 'linear'); assert.deepEqual(q.roots, [2])
assert.equal(solveQuadratic(0, 0, 5).kind, 'none'); assert.equal(solveQuadratic(0, 0, 0).kind, 'any'); assert.equal(solveQuadratic(NaN, 1, 1), null)
q = solveQuadratic(1, -1e8, 1); near(q.roots[0], 1e-8, 1e-12); near(q.roots[1], 1e8, 1)
q = solveQuadratic(2, 4, -6); assert.deepEqual(q.roots, [-3, 1])
let s = solveLinear([[2, 1], [1, 3]], [5, 10]); near(s.x[0], 1); near(s.x[1], 3)
s = solveLinear([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27]); near(s.x[0], 5); near(s.x[1], 3); near(s.x[2], -2)
s = solveLinear([[0, 1], [1, 0]], [2, 3]); near(s.x[0], 3); near(s.x[1], 2)
assert.ok(solveLinear([[1, 2], [2, 4]], [3, 6]).error); assert.ok(solveLinear([[1, NaN], [2, 4]], [3, 6]).error)
console.log('calc tools ok')
