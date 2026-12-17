import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import elements from '../data/elements.json'

const COLORS = {
  'alkali metal': 'bg-rose-pale border-rose/40',
  'alkaline earth metal': 'bg-flame-pale border-flame/40',
  'transition metal': 'bg-cobalt-pale border-cobalt/35',
  'post-transition metal': 'bg-paper-2 border-graphite/25',
  metalloid: 'bg-mint-pale border-mint/40',
  nonmetal: 'bg-white border-graphite/30',
  halogen: 'bg-amber-100 border-amber-400/60',
  'noble gas': 'bg-purple-100 border-purple-400/60',
  lanthanide: 'bg-sky-100 border-sky-400/60',
  actinide: 'bg-pink-100 border-pink-400/60'
}
const f = (z0) => elements.filter((e) => e.z >= z0 && e.z <= z0 + 14)

export default function PeriodicTable() {
  const [sel, setSel] = useState(elements[0])
  const [q, setQ] = useState('')
  const hit = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return null
    return new Set(elements.filter((e) => e.n.toLowerCase().includes(s) || e.s.toLowerCase() === s || String(e.z) === s).map((e) => e.z))
  }, [q])
  const main = elements.filter((e) => e.g !== null)

  const Cell = ({ e, style }) => (
    <button
      onClick={() => setSel(e)}
      style={style}
      aria-label={`${e.n}, atomic number ${e.z}`}
      aria-pressed={sel.z === e.z}
      data-testid={`el-${e.s}`}
      className={`press border rounded-[5px] flex flex-col items-center justify-center leading-none ${COLORS[e.c]} ${sel.z === e.z ? 'ring-2 ring-graphite' : ''} ${hit && !hit.has(e.z) ? 'opacity-25' : ''}`}
    >
      <span className="text-[8px] text-graphite/60 self-start pl-1">{e.z}</span>
      <span className="text-[14px] font-semibold">{e.s}</span>
    </button>
  )

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-7 py-10" data-testid="periodic-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-4">Periodic table</h1>

      <div className="bg-white border border-line rounded-2xl p-5 mb-4 flex flex-wrap gap-x-8 gap-y-2 items-center" data-testid="el-detail" aria-live="polite">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-4xl font-bold">{sel.s}</span>
          <span><span className="font-medium text-lg">{sel.n}</span><span className="block text-xs text-graphite/55 capitalize">{sel.c}</span></span>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-1 text-sm">
          <div><dt className="text-xs text-graphite/50">Atomic number</dt><dd className="font-mono" data-testid="el-z">{sel.z}</dd></div>
          <div><dt className="text-xs text-graphite/50">Atomic mass</dt><dd className="font-mono">{sel.m}</dd></div>
          <div><dt className="text-xs text-graphite/50">Group</dt><dd className="font-mono">{sel.g ?? 'f-block'}</dd></div>
          <div><dt className="text-xs text-graphite/50">Period</dt><dd className="font-mono">{sel.p}</dd></div>
        </dl>
      </div>

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name, symbol or number" aria-label="Search elements" className="w-full sm:w-80 border border-line rounded px-3.5 py-2.5 text-sm bg-white mb-4" data-testid="el-search" />

      <div className="overflow-x-auto pb-3">
        <div className="min-w-[780px]">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))', gridAutoRows: '46px' }}>
            {main.map((e) => <Cell key={e.z} e={e} style={{ gridColumn: e.g, gridRow: e.p }} />)}
          </div>
          {[['Lanthanides (57 to 71)', 57], ['Actinides (89 to 103)', 89]].map(([label, z0]) => (
            <div key={z0} className="mt-3">
              <div className="text-[11px] text-graphite/50 mb-1">{label}</div>
              <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))', gridAutoRows: '46px', width: '83.3%' }}>
                {f(z0).map((e) => <Cell key={e.z} e={e} />)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 text-xs">
        {Object.keys(COLORS).map((c) => <span key={c} className="flex items-center gap-1.5 capitalize"><span className={`w-3.5 h-3.5 rounded border ${COLORS[c]}`} />{c}</span>)}
      </div>
      <p className="text-xs text-graphite/50 mt-4">Atomic masses are standard values; for elements with no stable isotope the mass number of the longest-lived isotope is shown.</p>
    </div>
  )
}
