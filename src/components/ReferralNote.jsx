import React, { useState } from 'react'
import { takeNote } from '../lib/referral.js'

/** A one-time message after sign-up: whether the referral code was accepted. */
export default function ReferralNote() {
  const [note, setNote] = useState(() => takeNote())
  if (!note) return null
  return (
    <div className={`rounded-xl border px-4 py-3 mb-6 text-sm flex items-start gap-3 ${note.ok ? 'bg-mint/10 border-mint' : 'bg-flame-pale border-flame/40'}`} role="status" data-testid="referral-note">
      <span className="flex-1">{note.text}</span>
      <button onClick={() => setNote(null)} className="text-graphite/50 text-lg leading-none px-1" aria-label="Dismiss">×</button>
    </div>
  )
}
