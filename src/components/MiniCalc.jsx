import React, { useState } from 'react'

/** Evaluates + − × ÷ ( ) and decimals without eval. Returns a number, or null when the sum is not valid. */
export function calcEval(src) {
  const t = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '')
  if (!/^[0-9+\-*/().]+$/.test(t)) return null
  let i = 0
  const peek = () => t[i]
  function num() {
    if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw new Error('x'); i++; return v }
    if (peek() === '-') { i++; return -num() }
    const m = /^\d*\.?\d+|^\d+\.?/.exec(t.slice(i)); if (!m) throw new Error('x'); i += m[0].length; return parseFloat(m[0])
  }
  function term() { let v = num(); while (peek() === '*' || peek() === '/') { const o = t[i++]; const r = num(); v = o === '*' ? v * r : v / r } return v }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const o = t[i++]; const r = term(); v = o === '+' ? v + r : v - r } return v }
  try { const v = expr(); if (i !== t.length || !Number.isFinite(v)) return null; return Math.round(v * 1e10) / 1e10 } catch { return null }
}

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '(', '+', ')']

/** A small on-screen calculator for the CBT paper. */
export default function MiniCalc({ onClose }) {
  const [text, setText] = useState('')
  const [shown, setShown] = useState('0')
  const press = (k) => { setText((t) => t + k); setShown((s) => (s === '0' || s === 'Error' || /^=/.test(s) ? k : s + k)) }
  const equals = () => { const v = calcEval(text); if (v === null) { setShown('Error'); setText('') } else { setShown(String(v)); setText(String(v)) } }
  const clear = () => { setText(''); setShown('0') }
  return (
    <div className="fixed inset-0 z-30 bg-graphite/50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Calculator" data-testid="calc">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl p-5 w-full max-w-[360px]">
        <div className="flex justify-between items-center mb-3"><div className="font-display font-bold">Calculator</div><button onClick={onClose} aria-label="Close calculator" className="w-9 h-9 rounded-full bg-paper-2 font-bold">✕</button></div>
        <div className="bg-night text-zest rounded-2xl px-4 py-4 text-right font-display text-3xl font-extrabold min-h-[64px] overflow-x-auto whitespace-nowrap" data-testid="calc-display">{shown}</div>
        <div className="grid grid-cols-4 gap-2 mt-3">
          {KEYS.map((k) => (
            <button key={k} onClick={() => press(k)} className={`press h-12 rounded-xl font-bold text-lg ${/[÷×−+]/.test(k) ? 'bg-cobalt-pale text-cobalt-deep' : 'bg-paper-2'}`}>{k}</button>
          ))}
          <button onClick={clear} className="press h-12 rounded-xl font-bold bg-rose-pale text-rose" data-testid="calc-clear">C</button>
          <button onClick={equals} className="press h-12 rounded-xl font-bold bg-cobalt text-white col-span-4" data-testid="calc-equals">=</button>
        </div>
      </div>
    </div>
  )
}
