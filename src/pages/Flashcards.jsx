import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, displayCode } from '../data/courseData.js'
import { loadLesson } from '../lib/lessons.js'
import { readJson, writeJson } from '../lib/localJson.js'
import { buildQueue, review, summarize } from '../lib/leitner.js'

// Bold markers in lesson text (**word**) become real bold.
function Rich({ text }) {
  return String(text).split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))
}

async function loadCards(code) {
  const course = getCourse(code)
  const cards = []
  for (const t of course.topics) {
    const lesson = await loadLesson(code, t.id)
    for (const s of lesson?.sections || []) {
      if (!s.keyPoints || !s.keyPoints.length) continue
      cards.push({ id: `${code}::${t.id}::${s.id}`, topic: t.title, title: s.title, points: s.keyPoints })
    }
  }
  return cards
}

export default function Flashcards() {
  const { user, profile } = useAuth()
  const mine = (profile?.courses || []).filter((c) => getCourse(c))
  const [code, setCode] = useState(null)
  const [cards, setCards] = useState(null)
  const [error, setError] = useState(false)
  const storeKey = `fc_cards_v1_${user?.uid || 'guest'}`
  const [records, setRecords] = useState(() => readJson(storeKey, {}))
  const [queue, setQueue] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState({ seen: 0, knew: 0 })

  useEffect(() => {
    if (!code) return undefined
    let live = true
    setCards(null); setError(false); setQueue(null)
    loadCards(code).then((c) => { if (live) setCards(c) }).catch(() => { if (live) setError(true) })
    return () => { live = false }
  }, [code])

  const byId = useMemo(() => Object.fromEntries((cards || []).map((c) => [c.id, c])), [cards])
  const stats = cards ? summarize(cards.map((c) => c.id), records) : null

  function start() {
    setQueue(buildQueue(cards.map((c) => c.id), records))
    setFlipped(false)
    setDone({ seen: 0, knew: 0 })
  }

  function answer(knew) {
    const id = queue[0]
    const next = { ...records, [id]: review(records[id], knew) }
    setRecords(next)
    writeJson(storeKey, next)
    setDone((d) => ({ seen: d.seen + 1, knew: d.knew + (knew ? 1 : 0) }))
    // a missed card is shown again at the end of this session
    setQueue((q) => (knew ? q.slice(1) : [...q.slice(1), id]))
    setFlipped(false)
  }

  // ---- pick a course
  if (!code) {
    return (
      <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-12" data-testid="flashcards-pick">
        <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
        <h1 className="font-display text-2xl font-semibold mt-3 mb-2">Flashcards</h1>
        <p className="text-sm text-graphite/65 mb-6">Pick a course. Each card is a lesson part: try to recall its key points, flip, then say whether you knew them.</p>
        {mine.length === 0 && <p className="text-sm text-graphite/60">Add courses first, and your flashcards appear here.</p>}
        <div className="space-y-2">
          {mine.map((c) => (
            <button key={c} onClick={() => setCode(c)} className="press w-full text-left bg-white border border-line rounded-lg px-4 py-3.5" data-testid={`fc-course-${c}`}>
              <div className="font-mono text-xs text-cobalt-deep font-medium">{displayCode(c)}</div>
              <div className="text-sm font-medium">{getCourse(c).title}</div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-16 text-center">
        <p className="text-sm text-graphite/65 mb-4">We could not load the cards. Check your internet connection and try again.</p>
        <button onClick={() => { setError(false); setCode(null); setTimeout(() => setCode(code), 0) }} className="press bg-cobalt text-white px-5 py-3 rounded text-sm font-medium">Try again</button>
      </div>
    )
  }
  if (!cards) return <div className="max-w-[560px] mx-auto px-6 py-16 text-center text-sm text-graphite/60">Loading your cards…</div>

  // ---- overview
  if (!queue) {
    const nothing = stats.total === 0
    const ready = stats.due + Math.min(10, stats.fresh)
    return (
      <div className="max-w-[560px] mx-auto px-5 sm:px-7 py-12" data-testid="flashcards-overview">
        <button onClick={() => setCode(null)} className="text-sm text-cobalt font-medium">← Courses</button>
        <h1 className="font-display text-2xl font-semibold mt-3 mb-1">{displayCode(code)} flashcards</h1>
        {nothing ? (
          <p className="text-sm text-graphite/65 mt-3">This course has no lesson cards yet.</p>
        ) : (
          <>
            <p className="text-sm text-graphite/65 mb-6">{stats.total} cards · {stats.learned} well known</p>
            <div className="grid grid-cols-3 gap-3 mb-7 text-center">
              <div className="bg-white border border-line rounded-xl py-4"><div className="font-display text-2xl font-bold" data-testid="fc-due">{stats.due}</div><div className="text-xs text-graphite/55">due to review</div></div>
              <div className="bg-white border border-line rounded-xl py-4"><div className="font-display text-2xl font-bold" data-testid="fc-new">{stats.fresh}</div><div className="text-xs text-graphite/55">new</div></div>
              <div className="bg-white border border-line rounded-xl py-4"><div className="font-display text-2xl font-bold">{stats.learned}</div><div className="text-xs text-graphite/55">well known</div></div>
            </div>
            <button onClick={start} disabled={ready === 0} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-40" data-testid="fc-start">
              {ready === 0 ? 'Nothing due right now. Come back later.' : `Study ${ready} card${ready === 1 ? '' : 's'}`}
            </button>
          </>
        )}
      </div>
    )
  }

  // ---- finished
  if (queue.length === 0) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-16 text-center" data-testid="flashcards-done">
        <div className="font-display text-2xl font-semibold mb-2">Session done</div>
        <p className="text-sm text-graphite/65 mb-6">You went through {done.seen} card{done.seen === 1 ? '' : 's'} and knew {done.knew} first time. Cards you missed come back soon; the rest come back later.</p>
        <div className="flex gap-3 justify-center flex-wrap">
          <button onClick={() => setQueue(null)} className="press bg-cobalt text-white px-5 py-3 rounded text-sm font-medium">Back to {displayCode(code)}</button>
          <Link to="/tools" className="press border border-line px-5 py-3 rounded text-sm font-medium">More tools</Link>
        </div>
      </div>
    )
  }

  // ---- a card
  const card = byId[queue[0]]
  return (
    <div className="max-w-[560px] mx-auto px-5 sm:px-7 py-10" data-testid="flashcard">
      <div className="flex justify-between text-xs text-graphite/50 mb-4"><span>{displayCode(code)} · {card.topic}</span><span>{queue.length} left</span></div>
      <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 min-h-[260px] flex flex-col">
        <div className="font-mono text-[11px] text-flame uppercase tracking-wide mb-2">{flipped ? 'Key points' : 'Recall'}</div>
        <div className="font-display text-xl font-semibold mb-4"><Rich text={card.title} /></div>
        {flipped ? (
          <ul className="space-y-2 text-[15px] text-graphite/85 list-disc pl-5" data-testid="fc-back">
            {card.points.map((p, i) => <li key={i}><Rich text={p} /></li>)}
          </ul>
        ) : (
          <p className="text-sm text-graphite/55 mt-auto">Say the key points out loud or write them down. Then flip the card to check.</p>
        )}
      </div>
      {flipped ? (
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button onClick={() => answer(false)} className="press border border-line bg-white py-3.5 rounded font-medium text-sm" data-testid="fc-again">Missed it</button>
          <button onClick={() => answer(true)} className="press bg-cobalt text-white py-3.5 rounded font-medium text-sm" data-testid="fc-knew">I knew it</button>
        </div>
      ) : (
        <button onClick={() => setFlipped(true)} className="press w-full mt-4 bg-graphite text-white py-3.5 rounded font-medium text-sm" data-testid="fc-flip">Flip card</button>
      )}
    </div>
  )
}
