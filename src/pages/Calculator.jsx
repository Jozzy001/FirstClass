import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { evaluate, formatNumber } from '../lib/calc.js'

const ROWS = [
  [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log(']],
  [['√', 'sqrt('], ['x²', '^2'], ['xʸ', '^'], ['n!', '!'], ['%', '%']],
  [['π', ' pi '], ['e', ' e '], ['(', '('], [')', ')'], ['Ans', ' ans ']],
  [['7', '7'], ['8', '8'], ['9', '9'], ['÷', '/'], ['DEL', null]],
  [['4', '4'], ['5', '5'], ['6', '6'], ['×', '*'], ['AC', null]],
  [['1', '1'], ['2', '2'], ['3', '3'], ['−', '-'], ['=', null]],
  [['0', '0'], ['.', '.'], ['EXP', 'e'], ['+', '+'], ['', null]]
]
const KEY = 'fc_calc_mode'

export default function Calculator() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState(() => { try { return localStorage.getItem(KEY) === 'rad' ? 'rad' : 'deg' } catch { return 'deg' } })
  const [ans, setAns] = useState(0)
  const [history, setHistory] = useState([])
  const [shown, setShown] = useState(null) // the last "=" result, until the next key
  const input = useRef(null)

  const live = text.trim() ? evaluate(text, { mode, ans }) : null

  function equals() {
    const r = evaluate(text, { mode, ans })
    if (r.error) return setShown({ error: r.error })
    setAns(r.value)
    setHistory((h) => [{ expr: text, value: r.value }, ...h].slice(0, 6))
    setShown({ value: r.value })
    setText(formatNumber(r.value))
  }
  function press(label, insert) {
    if (label === 'AC') { setText(''); setShown(null); return }
    if (label === 'DEL') { setText((t) => t.slice(0, -1)); setShown(null); return }
    if (label === '=') return equals()
    if (!insert) return
    setShown(null)
    setText((t) => t + insert)
  }
  function toggleMode() {
    const m = mode === 'deg' ? 'rad' : 'deg'
    setMode(m)
    try { localStorage.setItem(KEY, m) } catch { /* not remembered */ }
  }
  useEffect(() => { /* keep typing possible on a computer */ }, [])

  return (
    <div className="max-w-[460px] mx-auto px-4 sm:px-6 py-10" data-testid="calculator-page">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-3 mb-4">Scientific calculator</h1>

      <div className="bg-graphite text-white rounded-2xl p-4 mb-3">
        <div className="flex justify-between items-center text-xs text-white/55 mb-2">
          <button onClick={toggleMode} className="press border border-white/25 rounded px-2.5 py-1 font-mono" aria-label="Switch between degrees and radians" data-testid="calc-mode">{mode === 'deg' ? 'DEG' : 'RAD'}</button>
          <span>{history[0] ? `${history[0].expr} =` : ' '}</span>
        </div>
        <input
          ref={input}
          value={text}
          onChange={(e) => { setText(e.target.value); setShown(null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') equals() }}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          aria-label="Expression"
          placeholder="0"
          className="w-full bg-transparent text-right font-mono text-2xl outline-none placeholder-white/30"
          data-testid="calc-input"
        />
        <div className="text-right font-mono text-sm h-5 mt-1" data-testid="calc-live" aria-live="polite">
          {shown && shown.error ? <span className="text-rose">{shown.error}</span> : live && live.value !== undefined && !shown ? <span className="text-white/60">= {formatNumber(live.value)}</span> : ''}
        </div>
      </div>

      <div className="grid gap-2" data-testid="calc-keys">
        {ROWS.map((row, r) => (
          <div key={r} className="grid grid-cols-5 gap-2">
            {row.map(([label, insert], c) => (
              label === '' ? <div key={c} /> : (
                <button
                  key={c}
                  onClick={() => press(label, insert)}
                  className={`press h-12 rounded-lg text-[15px] font-medium border ${label === '=' ? 'bg-flame text-white border-flame' : r >= 3 && /[0-9.]/.test(label) ? 'bg-white border-line' : label === 'AC' || label === 'DEL' ? 'bg-rose-pale border-rose/20 text-rose' : 'bg-paper-2 border-line'}`}
                  data-testid={`key-${label}`}
                >{label}</button>
              )
            ))}
          </div>
        ))}
      </div>

      {history.length > 0 && (
        <div className="mt-5" data-testid="calc-history">
          <div className="text-xs text-graphite/50 mb-1.5">Recent</div>
          <ul className="space-y-1">
            {history.map((h, i) => (
              <li key={i}><button onClick={() => setText(formatNumber(h.value))} className="w-full flex justify-between text-sm font-mono bg-white border border-line rounded px-3 py-2"><span className="text-graphite/60 truncate pr-3">{h.expr}</span><span>{formatNumber(h.value)}</span></button></li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-graphite/50 mt-5">You can also type on your keyboard. Powers use ^ (for example 2^10). Check DEG or RAD before using sin, cos and tan.</p>
    </div>
  )
}
