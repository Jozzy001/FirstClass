import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from './Avatar.jsx'
import { boardGroup, isExam } from '../lib/stage.js'
import { myRank, neighbours, pushBoard } from '../lib/board.js'
import { readLast, rememberOf, rivalMessage, saveLast, studyNudge } from '../lib/rivals.js'
import { getGameState } from '../lib/gamify.js'

// "Ada just passed you. Take a mock and take your place back." The nudge that keeps students competing.
// Shown on the dashboards and the leaderboard. Everything here is quiet if the board cannot be reached.
export default function CompeteCard({ compact = false }) {
  const { user, profile } = useAuth()
  const [state, setState] = useState({ loading: true })
  const exam = isExam(profile)
  const group = boardGroup(profile)
  const cta = exam ? { to: '/jamb/mocks', label: 'Take a mock test' } : { to: '/daily', label: "Take today's challenge" }

  useEffect(() => {
    let live = true
    if (!user) return undefined
    ;(async () => {
      try {
        if (getGameState().xp < 1) { if (live) setState({ loading: false, empty: true }); return }
        await pushBoard({ force: true })
        const [rank, near] = await Promise.all([myRank(group, 'weekly', user.uid), neighbours(group, 'weekly', user.uid)])
        const last = readLast(user.uid)
        const msg = rivalMessage(near, last, { kind: 'weekly' })
        saveLast(user.uid, rememberOf(near))
        if (live) setState({ loading: false, rank, msg })
      } catch {
        if (live) setState({ loading: false, failed: true })
      }
    })()
    return () => { live = false }
  }, [user, group])

  if (state.loading) return <div className="h-[92px] rounded-2xl bg-white/70 border-2 border-line skeleton mb-5" aria-busy="true" />

  const nudge = studyNudge(new Date(), { exam })
  const msg = state.msg
  const tone = msg?.kind === 'passed' ? 'border-rose bg-rose-pale' : msg?.kind === 'lead' ? 'border-mint bg-mint-pale' : msg?.kind === 'chased' ? 'border-sun bg-sun-pale' : 'border-cobalt/30 bg-cobalt-pale'
  const icon = msg?.kind === 'passed' ? '🚨' : msg?.kind === 'lead' ? '👑' : msg?.kind === 'chased' ? '👀' : '⚡'

  return (
    <section className={`compete-card rounded-2xl border-2 p-4 mb-5 ${state.empty || state.failed || !msg ? 'border-line bg-white' : tone}`} data-testid="compete-card" data-kind={msg?.kind || (state.empty ? 'empty' : 'plain')}>
      <div className="flex items-start gap-3">
        {msg?.rival ? (
          <div className="relative shrink-0"><Avatar avatar={msg.rival.avatar} photo={msg.rival.photo} name={msg.rival.name} size={48} /><span className="absolute -bottom-1 -right-1 text-[18px] float" aria-hidden="true">{icon}</span></div>
        ) : (
          <span className="text-[34px] shrink-0 float" aria-hidden="true">{state.empty ? '🏁' : '🏆'}</span>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-display font-extrabold text-[16px] leading-tight mb-0.5">
            {state.empty ? 'Join the leaderboard' : state.rank ? `You are #${state.rank.rank} this week` : 'Climb the leaderboard'}
          </div>
          <p className="text-[13.5px] text-graphite/75 leading-snug" data-testid="compete-text">
            {state.empty ? 'Earn your first XP by answering a few questions and you will appear on the board.' : msg ? msg.text : nudge}
          </p>
        </div>
      </div>
      {!compact && (
        <div className="flex flex-wrap gap-2 mt-3">
          <Link to={cta.to} className="press bg-cobalt text-white font-bold rounded-full px-5 py-2.5 text-sm" data-testid="compete-cta">{cta.label}</Link>
          <Link to="/leaderboard" className="press border-2 border-line bg-white font-bold rounded-full px-5 py-2.5 text-sm" data-testid="compete-board">See leaderboard</Link>
        </div>
      )}
    </section>
  )
}
