import React, { useEffect, useState } from 'react'
import { previewReferralCode } from '../lib/admin.js'
import { looksLikeCode, tidyCode } from '../lib/referral.js'

/**
 * The optional "referral code" box. Big and bright on purpose, so nobody misses it.
 * It checks the code as soon as six characters are typed and shows who it belongs to.
 * `onStatus` tells the form what is going on: 'empty' | 'typing' | 'checking' | 'valid' | 'invalid' | 'offline'.
 */
export default function ReferralBox({ value, onChange, onStatus, compact = false }) {
  const [status, setStatus] = useState({ state: 'empty' })
  const code = tidyCode(value)

  useEffect(() => {
    let live = true
    let next
    if (!code) next = { state: 'empty' }
    else if (code.length < 6) next = { state: 'typing' }
    else if (!looksLikeCode(code)) next = { state: 'invalid' }
    else next = null
    if (next) {
      setStatus(next)
      return undefined
    }
    setStatus({ state: 'checking' })
    const t = setTimeout(async () => {
      const r = await previewReferralCode(code)
      if (!live) return
      setStatus(r && r.valid ? { state: 'valid', name: r.name } : r && r.unavailable ? { state: 'offline' } : { state: 'invalid' })
    }, 350)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [code])

  useEffect(() => {
    if (onStatus) onStatus(status.state)
  }, [status.state]) // eslint-disable-line react-hooks/exhaustive-deps

  const ring =
    status.state === 'valid' ? 'border-mint bg-mint/10' : status.state === 'invalid' ? 'border-rose bg-rose/5' : 'border-flame bg-flame-pale'

  return (
    <div className={`rounded-2xl border-2 p-4 ${compact ? '' : 'mb-6'} ${ring}`} data-testid="referral-box">
      <label className="block">
        <span className="flex items-center gap-2 font-display text-[15px] font-semibold">
          <span aria-hidden="true">🎁</span> Did a Alma Online promoter send you?
          <span className="text-[11px] font-mono font-medium bg-white/80 border border-line rounded px-1.5 py-0.5 text-graphite/70">OPTIONAL</span>
        </span>
        <span className="block text-[12.5px] text-graphite/70 mt-1 mb-2.5">Enter their referral code so they get credit for bringing you. No code? Leave it empty and continue.</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase().slice(0, 12))}
          placeholder="e.g. ADA7K2"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-white border border-line rounded-lg px-4 py-3 font-mono text-lg tracking-[0.2em] uppercase focus:outline-none focus:border-cobalt"
          data-testid="referral-input"
        />
      </label>
      <div className="min-h-[22px] mt-2 text-[13px]" aria-live="polite" data-testid="referral-status">
        {status.state === 'checking' && <span className="text-graphite/60">Checking the code…</span>}
        {status.state === 'valid' && <span className="text-mint font-medium">✓ Referred by {status.name}</span>}
        {status.state === 'invalid' && <span className="text-rose">We do not know that code. Check it, or clear the box to continue without one.</span>}
        {status.state === 'offline' && <span className="text-graphite/60">Could not check the code right now. We will try again after you sign up.</span>}
      </div>
    </div>
  )
}
