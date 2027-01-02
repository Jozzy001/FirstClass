import React, { useEffect, useMemo, useRef, useState } from 'react'
import { buildQueue, createReader, englishVoices, speechSupported } from '../lib/speech.js'

// "Listen to this part": reads the part aloud with the voice already on the phone.
// units: [{ id, text, pause? }]; each id matches an element with data-speak="id" that gets highlighted while it is read.
const RATES = [0.85, 1, 1.15, 1.3]
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } }

function mark(id) {
  document.querySelectorAll('.speaking-now').forEach((el) => el.classList.remove('speaking-now'))
  if (!id) return
  const el = document.querySelector(`[data-speak="${id}"]`)
  if (el) {
    el.classList.add('speaking-now')
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch { /* old browser */ }
  }
}

export default function ListenBar({ units, resetKey }) {
  const [state, setState] = useState('idle')
  const [rate, setRate] = useState(() => Number(load('fc_tts_rate', '1')) || 1)
  const [voices, setVoices] = useState([])
  const [voiceName, setVoiceName] = useState(() => load('fc_tts_voice', ''))
  const [showVoice, setShowVoice] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const prepTimer = useRef(null)
  const rateRef = useRef(rate); rateRef.current = rate
  const voiceRef = useRef(null)
  const readerRef = useRef(null)
  const queue = useMemo(() => buildQueue(units), [units])
  const words = useMemo(() => units.reduce((n, u) => n + String(u.text || '').split(/\s+/).length, 0), [units])

  useEffect(() => {
    if (!speechSupported()) return undefined
    const sync = () => setVoices(englishVoices())
    sync()
    window.speechSynthesis.addEventListener?.('voiceschanged', sync)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', sync)
  }, [])
  useEffect(() => { voiceRef.current = voices.find((v) => v.name === voiceName) || voices[0] || null }, [voices, voiceName])

  // A new part (or leaving the page) stops the audio.
  useEffect(() => {
    const r = createReader({ queue, getVoice: () => voiceRef.current, getRate: () => rateRef.current, onState: setState, onUnit: mark })
    readerRef.current = r
    setState('idle')
    return () => { clearTimeout(prepTimer.current); setPreparing(false); r.stop(); mark(null) }
  }, [queue, resetKey])

  // A short, visible "getting ready" moment, so nobody thinks the app is slow or frozen.
  const begin = () => {
    const r2 = readerRef.current
    if (!r2) return
    setPreparing(true)
    clearTimeout(prepTimer.current)
    prepTimer.current = setTimeout(() => { setPreparing(false); r2.play() }, 1300)
  }
  const cancelPrep = () => { clearTimeout(prepTimer.current); setPreparing(false) }

  if (!speechSupported()) return null
  const r = readerRef.current
  const playing = state === 'playing'
  const btn = 'press w-11 h-11 rounded-full flex items-center justify-center text-[18px] font-bold'
  const pickRate = (v) => { setRate(v); rateRef.current = v; save('fc_tts_rate', String(v)); setTimeout(() => readerRef.current && readerRef.current.restart(), 0) }

  if (preparing) {
    return (
      <div className="sticky top-14 z-10 bg-white/95 backdrop-blur border-2 border-cobalt/30 rounded-2xl px-4 py-3.5 mb-5 shadow-card flex items-center gap-3" data-testid="listen-preparing" role="status" aria-live="polite">
        <span className="flex gap-1.5 items-end h-6" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className="w-1.5 rounded-full bg-cobalt eq-bar" style={{ height: 20, animationDelay: `${i * 0.12}s` }} />)}</span>
        <span className="flex-1 min-w-0"><span className="block font-display font-bold text-[15.5px] leading-tight">Getting ready to read…</span><span className="block text-[12.5px] text-graphite/60">Going through the whole part first</span></span>
        <button type="button" onClick={cancelPrep} className="press text-sm font-semibold text-graphite/60 px-2 py-2">Cancel</button>
      </div>
    )
  }
  if (state === 'idle') {
    return (
      <button type="button" onClick={begin} data-testid="listen-start" className="press lift w-full flex items-center gap-3 text-left bg-cobalt-pale border-2 border-cobalt/25 rounded-2xl px-4 py-3 mb-5">
        <span className="w-11 h-11 rounded-full bg-cobalt text-white flex items-center justify-center text-[20px] shrink-0" aria-hidden="true">🎧</span>
        <span className="min-w-0 flex-1"><span className="block font-display font-bold text-[16px] leading-tight">Listen to this part</span><span className="block text-[12.5px] text-graphite/60">About {Math.max(1, Math.round(words / 150))} min. Read aloud smoothly, then it sends you to the exercises.</span></span>
        <span className="font-bold text-cobalt-deep text-sm">Play</span>
      </button>
    )
  }
  return (
    <div className="sticky top-14 z-10 bg-white/95 backdrop-blur border-2 border-cobalt/30 rounded-2xl px-3 py-2.5 mb-5 shadow-card" data-testid="listen-bar" role="group" aria-label="Audio player">
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => r.skip(-1)} aria-label="Previous paragraph" className={`${btn} bg-paper-2`}>⏮</button>
        <button type="button" onClick={() => (playing ? r.pause() : r.play())} aria-label={playing ? 'Pause' : 'Resume'} data-testid="listen-toggle" className={`${btn} bg-cobalt text-white`}>{playing ? '⏸' : '▶'}</button>
        <button type="button" onClick={() => r.skip(1)} aria-label="Next paragraph" className={`${btn} bg-paper-2`}>⏭</button>
        <button type="button" onClick={() => r.stop()} aria-label="Stop" data-testid="listen-stop" className={`${btn} bg-paper-2`}>⏹</button>
        <div className="ml-auto flex gap-1" role="radiogroup" aria-label="Speed">
          {RATES.map((v) => (
            <button key={v} type="button" role="radio" aria-checked={rate === v} onClick={() => pickRate(v)} className={`press rounded-full px-2.5 py-1.5 text-[12px] font-bold border-2 ${rate === v ? 'border-cobalt bg-cobalt-pale text-cobalt-deep' : 'border-line text-graphite/60'}`}>{v}x</button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between mt-1.5 text-[12px] text-graphite/55">
        <span>{playing ? 'Reading aloud…' : 'Paused'}</span>
        {voices.length > 1 && <button type="button" onClick={() => setShowVoice((s) => !s)} className="font-semibold text-cobalt underline underline-offset-2">Change voice</button>}
      </div>
      {showVoice && voices.length > 1 && (
        <select value={voiceRef.current?.name || ''} onChange={(e) => { setVoiceName(e.target.value); save('fc_tts_voice', e.target.value); voiceRef.current = voices.find((v) => v.name === e.target.value) || null; setTimeout(() => readerRef.current && readerRef.current.restart(), 0) }} aria-label="Voice" className="mt-2 w-full border-2 border-line rounded-xl px-3 py-2 text-[14px] bg-white">
          {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
        </select>
      )}
    </div>
  )
}
