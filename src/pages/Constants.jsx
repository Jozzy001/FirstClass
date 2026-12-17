import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { CONSTANTS } from '../data/constants.js'

export default function Constants() {
  const [q, setQ] = useState('')
  const [copied, setCopied] = useState(null)
  const list = CONSTANTS.filter((c) => !q.trim() || (c.name + ' ' + c.symbol).toLowerCase().includes(q.trim().toLowerCase()))

  async function copy(c) {
    try { await navigator.clipboard.writeText(c.value); setCopied(c.symbol); setTimeout(() => setCopied(null), 1400) } catch { setCopied(null) }
  }
  return (
    <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-10" data-testid="constants-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-2">Physical constants</h1>
      <p className="text-sm text-graphite/65 mb-4">Tap a constant to copy its value, then paste it into the calculator.</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, for example gravity or k" aria-label="Search constants" className="w-full border border-line rounded px-3.5 py-2.5 text-sm bg-white mb-4" data-testid="const-search" />
      <ul className="space-y-2">
        {list.map((c) => (
          <li key={c.symbol + c.name}>
            <button onClick={() => copy(c)} className="press w-full text-left bg-white border border-line rounded-lg px-4 py-3 flex items-center justify-between gap-3" data-testid={`const-${c.symbol}`}>
              <span><span className="text-sm font-medium">{c.name}</span><span className="block text-xs text-graphite/50">{c.symbol}{c.exact ? ' · exact' : ''}</span></span>
              <span className="text-right font-mono text-sm">{copied === c.symbol ? <span className="text-mint">Copied</span> : <>{c.value}<span className="block text-xs text-graphite/55">{c.unit}</span></>}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-graphite/55">Nothing matches "{q}".</li>}
      </ul>
    </div>
  )
}
