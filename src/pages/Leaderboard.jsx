import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import CompeteCard from '../components/CompeteCard.jsx'
import { boardGroup, homeFor, isExam } from '../lib/stage.js'
import { loadBoard, myRank, pushBoard, untilReset } from '../lib/board.js'
import { getGameState } from '../lib/gamify.js'

const MEDALS = ['🥇', '🥈', '🥉']

function Row({ row, mine, index }) {
  return (
    <li
      data-testid={mine ? 'board-me' : 'board-row'}
      data-rank={row.rank}
      className={`board-row flex items-center gap-3 rounded-2xl px-3 py-2.5 border-2 ${mine ? 'me bg-mint-pale border-mint shadow-card' : 'bg-white border-line'}`}
      style={{ '--i': Math.min(index, 14) }}
    >
      <span className={`w-8 text-center font-display font-extrabold text-[17px] num ${mine ? 'text-mint' : 'text-graphite/55'}`}>{row.rank <= 3 ? MEDALS[row.rank - 1] : row.rank}</span>
      <Avatar avatar={row.avatar} photo={row.photo} name={row.name} size={42} />
      <span className={`flex-1 min-w-0 truncate font-semibold ${mine ? 'text-mint font-extrabold' : ''}`}>{row.name}{mine && <span className="chip bg-mint text-white ml-2 align-middle">You</span>}</span>
      <span className="font-display font-extrabold text-[17px] num">{row.xp.toLocaleString()}<span className="text-[11px] font-bold text-graphite/45 ml-1">XP</span></span>
    </li>
  )
}

export default function Leaderboard() {
  const { user, profile } = useAuth()
  const group = boardGroup(profile)
  const [kind, setKind] = useState('weekly') // weekly | overall
  const [rows, setRows] = useState(null)
  const [me, setMe] = useState(null)
  const [error, setError] = useState(false)
  const xp = getGameState().xp
  const reset = untilReset()

  const load = useCallback(async () => {
    setRows(null); setError(false)
    try {
      await pushBoard({ force: true }) // make sure this student's latest XP is on the board before reading it
      const [list, rank] = await Promise.all([loadBoard(group, kind), user ? myRank(group, kind, user.uid) : null])
      setRows(list); setMe(rank)
    } catch {
      setError(true)
    }
  }, [group, kind, user])
  useEffect(() => { load() }, [load])

  const mineInList = rows && user ? rows.find((r) => r.uid === user.uid) : null
  const mineRow = me && !mineInList ? { uid: user.uid, rank: me.rank, name: profile?.username || 'You', avatar: profile?.avatar || null, photo: profile?.photo || null, xp: me.xp } : null

  return (
    <div className="max-w-[640px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="leaderboard">
      <Link to={homeFor(profile)} className="text-sm text-graphite/60 font-medium">← Back</Link>
      <div className="hero-glow text-white rounded-3xl p-6 sm:p-7 mt-3 mb-5 relative overflow-hidden">
        <div className="text-[13px] font-semibold text-white/75">{isExam(profile) ? 'Exam candidates' : 'University students'}</div>
        <h1 className="font-display text-[30px] sm:text-[36px] font-extrabold leading-tight">Leaderboard</h1>
        <p className="text-[14px] text-white/80 mt-1 max-w-[420px]">Earn XP by reading lessons, answering questions and taking tests and mocks. The more you study, the higher you climb.</p>
        <div className="flex gap-2 mt-4 relative">
          <span className="chip bg-white text-night">{xp.toLocaleString()} XP</span>
          {me && <span className="chip bg-zest text-night">Rank #{me.rank}{me.total ? ` of ${me.total}` : ''}</span>}
        </div>
      </div>

      <CompeteCard compact />

      <div role="tablist" aria-label="Leaderboard type" className="grid grid-cols-2 gap-2 bg-paper-2 rounded-2xl p-1.5 mb-3">
        {[['weekly', 'This week'], ['overall', 'Overall best']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={kind === id} onClick={() => setKind(id)} data-testid={`board-tab-${id}`} className={`press rounded-xl py-2.5 text-[14px] font-bold transition-colors ${kind === id ? 'bg-white text-cobalt-deep shadow-card' : 'text-graphite/60'}`}>{label}</button>
        ))}
      </div>
      <p className="text-[12.5px] text-graphite/55 mb-3 px-1" data-testid="board-note">
        {kind === 'weekly' ? `XP earned since Monday. The week resets in ${reset.days ? `${reset.days}d ` : ''}${reset.hours}h ${reset.minutes}m.` : 'All the XP you have ever earned.'}
      </p>

      {error && (
        <div className="bg-white border-2 border-line rounded-2xl p-6 text-center" role="alert">
          <p className="text-sm text-graphite/70 mb-3">We could not load the leaderboard. Check your internet connection.</p>
          <button onClick={load} className="press bg-cobalt text-white font-bold rounded-full px-5 py-2.5 text-sm">Try again</button>
        </div>
      )}
      {!error && rows === null && (
        <ul className="space-y-2" aria-busy="true">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} className="h-[62px] rounded-2xl bg-white/70 border-2 border-line skeleton" />)}</ul>
      )}
      {!error && rows && rows.length === 0 && (
        <div className="bg-white border-2 border-line rounded-2xl p-8 text-center" data-testid="board-empty">
          <div className="text-[44px] mb-2" aria-hidden="true">🏁</div>
          <div className="font-display text-lg font-bold mb-1">{kind === 'weekly' ? 'Nobody has earned XP this week yet' : 'The board is empty'}</div>
          <p className="text-sm text-graphite/60">Answer a few questions and you could be in first place.</p>
        </div>
      )}
      {!error && rows && rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map((r, i) => <Row key={r.uid} row={r} mine={!!user && r.uid === user.uid} index={i} />)}
          {mineRow && (<><li className="text-center text-graphite/40 text-lg leading-none" aria-hidden="true">⋮</li><Row row={mineRow} mine index={rows.length} /></>)}
        </ul>
      )}
      {!error && rows && me === null && user && (
        <p className="text-[13px] text-graphite/60 text-center mt-4" data-testid="board-join">You are not on this board yet. Answer some questions and you will appear here.</p>
      )}
    </div>
  )
}
