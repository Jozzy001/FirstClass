import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, convert } from '../lib/units.js'
import { formatNumber } from '../lib/calc.js'

export default function Converter() {
  const [cat, setCat] = useState('Length')
  const units = Object.keys(CATEGORIES[cat].units)
  const [from, setFrom] = useState('m')
  const [to, setTo] = useState('ft')
  const [text, setText] = useState('1')

  function pick(c) {
    const u = Object.keys(CATEGORIES[c].units)
    setCat(c); setFrom(u[0]); setTo(u[1] || u[0])
  }
  const v = text.trim() === '' ? NaN : Number(text)
  const out = convert(cat, v, from, to)

  return (
    <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-10" data-testid="converter-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-4">Unit converter</h1>

      <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Kind of unit">
        {Object.keys(CATEGORIES).map((c) => (
          <button key={c} role="tab" aria-selected={c === cat} onClick={() => pick(c)} data-testid={`cat-${c}`}
            className={`press px-3 py-2 rounded-full text-sm border ${c === cat ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{c}</button>
        ))}
      </div>

      <div className="bg-white border border-line rounded-2xl p-5">
        <label className="block text-sm mb-3">Value
          <input value={text} onChange={(e) => setText(e.target.value)} inputMode="decimal" className="mt-1 w-full border border-line rounded px-3.5 py-3 text-base font-mono" data-testid="conv-value" />
        </label>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <label className="text-sm">From
            <select value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full border border-line rounded px-3 py-3 bg-white" data-testid="conv-from">{units.map((u) => <option key={u}>{u}</option>)}</select>
          </label>
          <button onClick={() => { setFrom(to); setTo(from) }} className="press border border-line rounded px-3 py-3 mb-0" aria-label="Swap units" data-testid="conv-swap">⇄</button>
          <label className="text-sm">To
            <select value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full border border-line rounded px-3 py-3 bg-white" data-testid="conv-to">{units.map((u) => <option key={u}>{u}</option>)}</select>
          </label>
        </div>
        <div className="mt-5 bg-paper-2 rounded-xl px-4 py-4" aria-live="polite">
          {out === null ? <span className="text-sm text-graphite/55">Enter a number to convert.</span> : (
            <div><span className="text-sm text-graphite/60">{formatNumber(v)} {from} =</span><div className="font-mono text-2xl font-semibold break-all" data-testid="conv-result">{formatNumber(out)} <span className="text-base text-graphite/60">{to}</span></div></div>
          )}
        </div>
      </div>
    </div>
  )
}
