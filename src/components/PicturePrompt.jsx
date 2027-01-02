import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AvatarPicker from './AvatarPicker.jsx'

// First time a student opens their home screen without a picture: ask them to pick an avatar or upload a photo.
// Skipping hides it for three days, so it is never a wall.
const KEY = 'fc_pic_skip_v1'
const HOMES = ['/', '/jamb', '/postutme']
const DAYS = 3

function skippedRecently(uid) {
  try {
    const at = Number(window.localStorage.getItem(`${KEY}_${uid}`) || 0)
    return at && Date.now() - at < DAYS * 86400000
  } catch {
    return true // storage blocked: never nag
  }
}

export default function PicturePrompt() {
  const { user, profile } = useAuth()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(false)
  if (hidden || !user || !profile || profile.avatar || profile.photo) return null
  if (!HOMES.includes(pathname) || skippedRecently(user.uid)) return null
  if (import.meta.env.VITE_E2E && window.__FC_TEST__) return null
  const skip = () => {
    try { window.localStorage.setItem(`${KEY}_${user.uid}`, String(Date.now())) } catch { /* fine */ }
    setHidden(true)
  }
  return (
    <div className="fixed inset-0 z-40 bg-night/70 backdrop-blur-sm flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="Choose your picture" data-testid="picture-prompt">
      <div className="bg-white w-full sm:max-w-[520px] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92dvh] overflow-y-auto pb-[max(20px,env(safe-area-inset-bottom))] sheet-up">
        <h2 className="font-display text-[24px] font-extrabold leading-tight">Pick your look</h2>
        <p className="text-[14px] text-graphite/65 mb-4">Upload a photo or choose one of 90 avatars. This is how other students see you on the leaderboard.</p>
        <AvatarPicker compact onDone={() => setHidden(true)} />
        <button onClick={skip} className="press w-full mt-4 py-3 text-[14px] font-semibold text-graphite/55" data-testid="picture-skip">Skip for now</button>
      </div>
    </div>
  )
}
