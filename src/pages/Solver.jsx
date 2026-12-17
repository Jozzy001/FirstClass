import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { solveLinear, solveQuadratic } from '../lib/solver.js'
import { formatNumber } from '../lib/calc.js'

const num = (s) => (String(s).trim() === '' ? NaN : Number(s))
const Box = ({ value, onChange, label, id }) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" aria-label={label} placeholder="0" data-testid={id}
    className="w-full border border-line rounded px-2 py-2.5 text-center font-mono text-sm" />
)
const fmtC = (z) => `${formatNumber(z.re)} ${z.im < 0 ? '−' : '+'} ${formatNumber(Math.abs(z.im))}i`

export default function Solver() {
  const [mode, setMode] = useState('quad')
  const [q, setQ] = useState(['1', '-3', '2'])
  const [n, setN] = useState(2)
  const [A, setA] = useState([['2', '1', '0'], ['1', '3', '0'], ['0', '0', '1']])
  const [b, setB] = useState(['5', '10', '1'])
  const setCell = (i, j, v) => setA((m) => m.map((r, x) => (x === i ? r.map((c, y) => (y === j ? v : c)) : r)))

  const quad = mode === 'quad' ? solveQuadratic(num(q[0]), num(q[1]), num(q[2])) : null
  const lin = mode === 'lin' ? solveLinear(A.slice(0, n).map((r) => r.slice(0, n).map(num)), b.slice(0, n).map(num)) : null
  const names = ['x', 'y', 'z']

  return (
    <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-10" data-testid="solver-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-4">Equation solver</h1>
      <div className="flex gap-2 mb-5">
        {[['quad', 'Quadratic'], ['lin', 'Simultaneous']].map(([id, label]) => (
          <button key={id} onClick={() => setMode(id)} aria-pressed={mode === id} data-testid={`solver-${id}`}
            className={`press px-4 py-2 rounded-full text-sm border ${mode === id ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{label}</button>
        ))}
      </div>

      {mode === 'quad' && (
        <div className="bg-white border border-line rounded-2xl p-5">
          <div className="text-sm text-graphite/65 mb-3">Solve ax² + bx + c = 0</div>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {['a', 'b', 'c'].map((l, i) => (
              <label key={l} className="text-sm text-center">{l}<Box value={q[i]} onChange={(v) => setQ((s) => s.map((x, j) => (j === i ? v : x)))} label={l} id={`q-${l}`} /></label>
            ))}
          </div>
          <div className="bg-paper-2 rounded-xl px-4 py-4 text-sm" data-testid="quad-result" aria-live="polite">
            {!quad && 'Fill in a, b and c.'}
            {quad && quad.kind === 'two' && <div>Two real roots: <strong className="font-mono">x = {formatNumber(quad.roots[0])}</strong> and <strong className="font-mono">x = {formatNumber(quad.roots[1])}</strong></div>}
            {quad && quad.kind === 'one' && <div>One repeated root: <strong className="font-mono">x = {formatNumber(quad.roots[0])}</strong></div>}
            {quad && quad.kind === 'complex' && <div>No real roots. Complex roots: <strong className="font-mono">{fmtC(quad.roots[0])}</strong> and <strong className="font-mono">{fmtC(quad.roots[1])}</strong></div>}
            {quad && quad.kind === 'linear' && <div>This is not a quadratic (a = 0). The equation is linear: <strong className="font-mono">x = {formatNumber(quad.roots[0])}</strong></div>}
            {quad && quad.kind === 'none' && 'No solution.'}
            {quad && quad.kind === 'any' && 'Every x is a solution.'}
            {quad && quad.discriminant !== undefined && <div className="text-xs text-graphite/55 mt-2">Discriminant b² − 4ac = {formatNumber(quad.discriminant)}</div>}
          </div>
        </div>
      )}

      {mode === 'lin' && (
        <div className="bg-white border border-line rounded-2xl p-5">
          <div className="flex gap-2 mb-4 text-sm">
            {[2, 3].map((k) => (
              <button key={k} onClick={() => setN(k)} aria-pressed={n === k} data-testid={`lin-${k}`} className={`press px-3 py-1.5 rounded border ${n === k ? 'bg-graphite text-white border-graphite' : 'bg-white border-line'}`}>{k} equations</button>
            ))}
          </div>
          <div className="space-y-2 mb-4">
            {Array.from({ length: n }, (_, i) => (
              <div key={i} className="grid items-center gap-1.5" style={{ gridTemplateColumns: `repeat(${n}, 1fr) auto 1fr` }}>
                {Array.from({ length: n }, (_, j) => <Box key={j} value={A[i][j]} onChange={(v) => setCell(i, j, v)} label={`Row ${i + 1}, ${names[j]}`} id={`a-${i}-${j}`} />)}
                <span className="text-graphite/50 px-1">=</span>
                <Box value={b[i]} onChange={(v) => setB((s) => s.map((x, k) => (k === i ? v : x)))} label={`Row ${i + 1} right side`} id={`b-${i}`} />
              </div>
            ))}
          </div>
          <p className="text-xs text-graphite/55 mb-3">Boxes are the numbers in front of {names.slice(0, n).join(', ')}. For {n === 2 ? '2x + y = 5' : '2x + y + 0z = 5'}, type {n === 2 ? '2, 1 and 5' : '2, 1, 0 and 5'}.</p>
          <div className="bg-paper-2 rounded-xl px-4 py-4 text-sm" data-testid="lin-result" aria-live="polite">
            {lin.error ? <span className="text-flame">{lin.error}</span> : lin.x.map((v, i) => <div key={i} className="font-mono">{names[i]} = {formatNumber(Math.abs(v) < 1e-12 ? 0 : v)}</div>)}
          </div>
        </div>
      )}
    </div>
  )
}
