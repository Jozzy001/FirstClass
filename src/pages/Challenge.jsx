import React, { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, getAllCourses, displayCode, loadCourseQuestions } from '../data/courseData.js'
import { useLoaded } from '../lib/useLoaded.js'
import LoadingBlock from '../components/LoadingBlock.jsx'
import Confetti from '../components/Confetti.jsx'
import { QuestionImage, QuestionPassage, OptionBody } from '../components/QuestionMedia.jsx'
import { readJson, writeJson } from '../lib/localJson.js'
import {
  CHALLENGE_SIZE, newSeed, cleanSeed, cleanName, parseScore, pickQuestions,
  challengePath, compare, shareMessage, whatsappUrl
} from '../lib/challenge.js'

const NAME_KEY = 'fc_challenge_name'

function firstName(profile) {
  return cleanName(String(profile?.username || '').split(/\s+/)[0])
}

// /challenge  ->  choose a course to challenge a friend on
function Picker() {
  const { profile } = useAuth()
  const mine = (profile?.courses || []).map((c) => getCourse(c)).filter(Boolean)
  const list = mine.length ? mine : getAllCourses().slice(0, 12)
  return (
    <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-12" data-testid="challenge-picker">
      <Link to="/tools" className="text-sm text-cobalt font-medium">← Study tools</Link>
      <h1 className="font-display text-2xl font-semibold mt-4 mb-2">Challenge a friend</h1>
      <p className="text-sm text-graphite/65 mb-6">Pick a course. You answer 10 questions, then send your friend a link. They answer the same 10 and you see who scores higher.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {list.map((c) => (
          <Link key={c.code} to={`/challenge/${encodeURIComponent(c.code)}`} className="press bg-white border border-line rounded-lg p-4 lift" data-testid={`pick-${c.code}`}>
            <div className="font-mono text-xs text-cobalt mb-1">{displayCode(c.code)}</div>
            <div className="text-sm font-medium leading-snug">{c.title}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function Play({ code, seedParam }) {
  const { user, profile } = useAuth()
  const [search] = useSearchParams()
  const meta = getCourse(code) || getCourse(String(code).toUpperCase())
  const [seed] = useState(() => cleanSeed(seedParam) || newSeed())
  const fromName = cleanName(search.get('from'))
  const [stage, setStage] = useState('intro')
  const [name, setName] = useState(() => cleanName(readJson(NAME_KEY, {}).name) || firstName(profile))
  const [i, setI] = useState(0)
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState(0)
  const [copied, setCopied] = useState(false)

  const loaded = useLoaded(meta ? () => loadCourseQuestions(meta.code) : null, meta?.code || 'none')
  const questions = useMemo(() => (loaded.data ? pickQuestions(loaded.data, seed) : []), [loaded.data, seed])
  const total = questions.length
  const theirs = parseScore(search.get('score'), total || CHALLENGE_SIZE)
  const friendScore = fromName && theirs !== null ? theirs : null

  if (!meta) {
    return (
      <div className="max-w-[520px] mx-auto px-6 py-20 text-center" data-testid="challenge-missing">
        <p className="text-graphite/65 mb-4">We could not find that course. The link may be incomplete.</p>
        <Link to="/challenge" className="text-cobalt font-medium">Pick a course</Link>
      </div>
    )
  }
  if (loaded.status !== 'ready') return <LoadingBlock state={loaded} label="Getting the questions" />
  if (total === 0) {
    return (
      <div className="max-w-[520px] mx-auto px-6 py-20 text-center">
        <p className="text-graphite/65 mb-4">{displayCode(meta.code)} has no questions ready for a challenge yet.</p>
        <Link to="/challenge" className="text-cobalt font-medium">Pick another course</Link>
      </div>
    )
  }

  const label = displayCode(meta.code)

  if (stage === 'intro') {
    return (
      <div className="max-w-[520px] mx-auto px-6 py-14" data-testid="challenge-intro">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3">Friend challenge · {label}</div>
        <h1 className="font-display text-2xl font-semibold mb-2">
          {friendScore !== null ? `${fromName} scored ${friendScore}/${total}. Can you beat it?` : `${total} questions on ${meta.title}`}
        </h1>
        <p className="text-sm text-graphite/65 mb-6">
          {friendScore !== null
            ? `Answer the same ${total} questions ${fromName} did, then see who scored higher.`
            : `Answer them, then send your friend a link. They get the same ${total} questions and you see who scores higher.`}
        </p>
        <label className="block text-sm font-medium mb-1.5" htmlFor="challenge-name">Your first name</label>
        <input id="challenge-name" value={name} onChange={(e) => setName(cleanName(e.target.value))} maxLength={20} placeholder="e.g. Ada" autoComplete="given-name"
          className="w-full border border-line rounded px-4 py-3 text-[15px] mb-5 bg-white" data-testid="challenge-name" />
        <button disabled={!name} onClick={() => { writeJson(NAME_KEY, { name }); setStage('quiz') }}
          className="press w-full bg-flame text-white py-3.5 rounded font-medium text-sm disabled:opacity-50" data-testid="challenge-start">
          Start the challenge
        </button>
      </div>
    )
  }

  if (stage === 'done') {
    const outcome = compare(score, friendScore)
    const link = `${window.location.origin}${challengePath(meta.code, seed, name, score)}`
    const msg = shareMessage({ name, label, score, total, link, reply: friendScore !== null })
    const headline = { win: `You beat ${fromName}!`, tie: `A tie with ${fromName}.`, lose: `${fromName} edged it this time.`, none: 'Challenge complete.' }[outcome]
    // The phone's own share menu (WhatsApp, Telegram, SMS, Instagram, email...). Not every browser has one.
    const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    async function shareAnywhere() {
      try { await navigator.share({ title: 'Alma Online challenge', text: msg.replace(link, '').trim(), url: link }) } catch { /* closed without sending */ }
    }
    async function copy() {
      try {
        await navigator.clipboard.writeText(link)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch {
        window.prompt('Copy this link', link)
      }
    }
    return (
      <div className="max-w-[520px] mx-auto px-6 py-14 text-center" data-testid="challenge-done">
        {outcome === 'win' || (outcome === 'none' && score >= Math.ceil(total * 0.7)) ? <Confetti /> : null}
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3">{label} · {headline}</div>
        <div className="font-display text-6xl font-bold mb-1 num" data-testid="challenge-score">{score}<span className="text-graphite/35 text-3xl"> / {total}</span></div>
        {friendScore !== null && (
          <p className="text-graphite/65 mb-1" data-testid="challenge-versus">{name}: {score} · {fromName}: {friendScore}</p>
        )}
        <p className="text-graphite/65 mb-7">{friendScore !== null ? 'Send it back and keep the game going.' : 'Now share it with a friend and see if they can beat you.'}</p>
        {canShare && (
          <button onClick={shareAnywhere} className="press w-full bg-flame text-white py-3.5 rounded font-medium text-sm mb-3" data-testid="challenge-share">
            {friendScore !== null ? 'Challenge them back' : 'Share the challenge'}
          </button>
        )}
        <a href={whatsappUrl(msg)} target="_blank" rel="noopener noreferrer"
          className={`press block py-3.5 rounded font-medium text-sm mb-3 ${canShare ? 'border border-line' : 'bg-mint text-white'}`} data-testid="challenge-whatsapp">
          {canShare ? 'WhatsApp' : friendScore !== null ? 'Challenge them back on WhatsApp' : 'Send on WhatsApp'}
        </a>
        <button onClick={copy} className="press w-full border border-line py-3 rounded font-medium text-sm mb-8" data-testid="challenge-copy">
          {copied ? 'Link copied' : 'Copy link'}
        </button>
        <div className="flex gap-3 justify-center text-sm">
          <Link to="/challenge" className="text-cobalt font-medium">Another course</Link>
          {user ? <Link to="/" className="text-cobalt font-medium">Dashboard</Link> : <Link to="/signup" className="text-cobalt font-medium" data-testid="challenge-signup">Create a free account</Link>}
        </div>
      </div>
    )
  }

  const q = questions[i]
  function pick(idx) {
    if (selected !== null) return
    setSelected(idx)
    if (idx === q.correctIndex) setScore((s) => s + 1)
  }
  function next() {
    if (i + 1 < total) { setI(i + 1); setSelected(null) } else setStage('done')
  }

  return (
    <div className="max-w-[640px] mx-auto px-5 sm:px-7 py-12" data-testid="challenge-quiz">
      <div className="flex justify-between items-center text-xs text-graphite/55 mb-3">
        <span className="font-mono">Challenge · {label}</span>
        <span>Question {i + 1} of {total}</span>
      </div>
      <div className="h-1.5 bg-paper-2 rounded-full mb-6 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-flame rounded-full transition-all duration-500" style={{ width: `${((i + (selected !== null ? 1 : 0)) / total) * 100}%` }} />
      </div>
      <div className="bg-white border border-line rounded-2xl p-6 sm:p-8">
        <QuestionPassage question={q} />
        <div className="font-display text-lg font-semibold mb-6 leading-relaxed whitespace-pre-wrap">{q.prompt}</div>
        <QuestionImage question={q} />
        <div className="space-y-2.5">
          {q.options.map((opt, oi) => {
            const isCorrect = oi === q.correctIndex
            const isSel = oi === selected
            let cls = 'border-line hover:border-cobalt'
            if (selected !== null && isCorrect) cls = 'border-mint bg-mint-pale'
            else if (selected !== null && isSel) cls = 'border-rose bg-rose-pale'
            return (
              <button key={oi} onClick={() => pick(oi)} data-testid={`ch-opt-${oi}`}
                className={`press w-full flex items-center gap-3.5 border-2 rounded-xl px-4 py-3.5 text-left text-sm transition-colors min-h-[48px] ${cls} ${selected !== null && isSel && !isCorrect ? 'shake' : ''}`}>
                <span className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs bg-cobalt-pale text-cobalt-deep flex-shrink-0">{String.fromCharCode(65 + oi)}</span>
                <OptionBody opt={opt} letter={String.fromCharCode(65 + oi)} />
                {selected !== null && isCorrect && <span className="text-mint font-bold pop-now" aria-hidden="true">✓</span>}
                {selected !== null && isSel && !isCorrect && <span className="text-rose font-bold" aria-hidden="true">✗</span>}
              </button>
            )
          })}
        </div>
        {selected !== null && (
          <div className="feedback-in mt-5 bg-paper-2 rounded-lg px-5 py-4 text-[13.5px] text-graphite/70">
            <strong className="text-graphite">{selected === q.correctIndex ? 'Correct. ' : 'Not quite. '}</strong>
            {q.explanation}
          </div>
        )}
        {selected !== null && (
          <button onClick={next} className="press mt-5 w-full bg-flame text-white py-3.5 rounded font-medium text-sm" data-testid="challenge-next">
            {i + 1 < total ? 'Next question' : 'Finish challenge'}
          </button>
        )}
      </div>
    </div>
  )
}

export default function Challenge() {
  const { code, seed } = useParams()
  if (!code) return <Picker />
  return <Play key={`${code}|${seed || 'new'}`} code={code} seedParam={seed} />
}
