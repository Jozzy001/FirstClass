import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { RANKS, XP_RULES, getGameState } from '../lib/gamify.js'
import { useCountUp } from '../lib/useMotion.js'

const PART_LABELS = [
  ['exercises', 'Lesson exercises'],
  ['notes', 'Topics opened'],
  ['questions', 'Practice and test questions'],
  ['tests', 'Course tests finished'],
  ['daily', 'Daily challenges'],
  ['days', 'Days you showed up']
]

export default function Achievements() {
  const game = useMemo(() => getGameState(), [])
  const xpShown = useCountUp(game.xp, { duration: 1000 })
  const earned = game.badges.filter((b) => b.earned)
  const locked = game.badges.filter((b) => !b.earned)
  const r = game.rank

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-7 py-8 sm:py-12" data-testid="achievements">
      <Link to="/" className="text-sm text-graphite/60 inline-block py-2 mb-3">← Dashboard</Link>

      <section className="bg-graphite text-white rounded-2xl p-6 sm:p-8 mb-6 rise sheen" style={{ '--i': 0 }} data-testid="rank-hero">
        <div className="flex items-center gap-4 mb-5">
          <div className="text-5xl" aria-hidden="true">{r.rank.icon}</div>
          <div>
            <div className="font-mono text-[11px] text-white/55 uppercase tracking-wide">Your rank</div>
            <div className="font-display text-3xl font-bold leading-tight">{r.rank.name}</div>
          </div>
          <div className="ml-auto text-right">
            <div className="font-display text-3xl font-bold leading-none">{xpShown}</div>
            <div className="font-mono text-[11px] text-white/55 uppercase tracking-wide mt-1">XP</div>
          </div>
        </div>
        <div className="h-2.5 bg-white/15 rounded-full overflow-hidden" role="progressbar" aria-valuenow={r.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next rank">
          <div className="h-full bg-flame rounded-full transition-all duration-700" style={{ width: `${r.pct}%` }} />
        </div>
        <div className="text-sm text-white/70 mt-3">
          {r.next ? `${r.xpToNext} XP to ${r.next.name}` : 'You have reached the top rank. Keep going!'}
        </div>
      </section>

      <section className="mb-8" data-testid="badge-section">
        <h2 className="font-display text-xl font-semibold mb-1">Badges</h2>
        <p className="text-sm text-graphite/60 mb-4">{earned.length} of {game.badges.length} unlocked</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {[...earned, ...locked].map((b, bi) => (
            <div
              key={b.id}
              style={{ '--i': bi }}
              className={`rounded-xl border p-4 text-center ${b.earned ? 'bg-white border-flame/30 pop' : 'bg-paper-2 border-line'}`}
              data-testid={b.earned ? 'badge-earned' : 'badge-locked'}
            >
              <div className={`text-3xl mb-2 ${b.earned ? '' : 'grayscale opacity-40'}`} aria-hidden="true">{b.icon}</div>
              <div className="text-[13.5px] font-semibold leading-tight">{b.name}</div>
              <div className="text-[12px] text-graphite/60 mt-1 leading-snug">{b.desc}</div>
              {!b.earned && (
                <div className="mt-3">
                  <div className="h-1.5 bg-white rounded-full overflow-hidden">
                    <div className="h-full bg-cobalt/60 rounded-full" style={{ width: `${Math.round((b.value / b.target) * 100)}%` }} />
                  </div>
                  <div className="text-[11px] text-graphite/50 mt-1 font-mono">{b.value} / {b.target}</div>
                </div>
              )}
              {b.earned && <div className="text-[11px] text-mint font-medium mt-2">Unlocked</div>}
            </div>
          ))}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-4 mb-8 items-start">
        <section className="bg-white border border-line rounded-2xl p-6" data-testid="xp-breakdown">
          <h2 className="font-display text-lg font-semibold mb-4">Where your XP came from</h2>
          <div className="divide-y divide-line">
            {PART_LABELS.map(([k, label]) => (
              <div key={k} className="py-2.5 flex justify-between text-sm">
                <span className="text-graphite/70">{label}</span>
                <span className="font-mono font-medium">{Math.round(game.parts[k])}</span>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-graphite/55 mt-4 leading-relaxed">
            Earn more: {XP_RULES.exerciseRight} XP for each lesson exercise you get right, {XP_RULES.questionRight} XP for each practice question,
            {' '}{XP_RULES.topicOpened} XP for each topic you open, up to {XP_RULES.testBase + Math.round(100 * XP_RULES.testPerPoint)} XP for a course test, and
            {' '}{XP_RULES.dailyRight} XP per daily challenge answer.
          </p>
        </section>

        <section className="bg-white border border-line rounded-2xl p-6" data-testid="rank-ladder">
          <h2 className="font-display text-lg font-semibold mb-4">The ranks</h2>
          <div className="space-y-2.5">
            {RANKS.map((rk, ri) => (
              <div key={rk.name} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${ri === r.index ? 'bg-flame-pale border border-flame/25' : ri < r.index ? 'opacity-70' : ''}`}>
                <span className="text-xl" aria-hidden="true">{rk.icon}</span>
                <span className="text-sm font-medium">{rk.name}</span>
                <span className="ml-auto text-xs font-mono text-graphite/55">{ri < r.index ? '✓' : `${rk.from} XP`}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
