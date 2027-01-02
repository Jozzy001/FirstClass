import React, { useRef, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { AVATARS, ADMIN_AVATAR } from '../data/avatars.js'
import { photoFromFile } from '../lib/photo.js'
import { pushBoard } from '../lib/board.js'
import Avatar from './Avatar.jsx'

// Pick a picture avatar (90 to choose from) or upload a photo. Saved straight to the student's profile.
export default function AvatarPicker({ onDone, compact = false }) {
  const { user, profile, refreshProfile, isAdmin } = useAuth()
  const list = isAdmin ? [ADMIN_AVATAR, ...AVATARS] : AVATARS
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [preview, setPreview] = useState(null) // { avatar } or { photo }
  const fileRef = useRef(null)
  const shown = preview || { avatar: profile?.avatar || null, photo: profile?.photo || null }

  async function save(patch) {
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      await setDoc(doc(db, 'users', user.uid), patch, { merge: true })
      await refreshProfile()
      setTimeout(() => pushBoard({ force: true }), 400)
      setPreview(null)
      if (onDone) onDone()
    } catch {
      setError('We could not save that. Check your internet connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const pickAvatar = (a) => { setPreview({ avatar: a.id, photo: null }); save({ avatar: a.id, photo: null }) }

  async function onFile(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    try {
      const photo = await photoFromFile(file)
      setPreview({ photo, avatar: null })
      await save({ photo, avatar: null })
    } catch (err) {
      setError(err.message || 'We could not use that photo.')
    }
  }

  return (
    <div data-testid="avatar-picker">
      <div className="flex items-center gap-4 mb-4">
        <Avatar avatar={shown.avatar} photo={shown.photo} name={profile?.username} size={compact ? 64 : 84} className="shadow-card avatar-pop" />
        <div className="min-w-0">
          <div className="font-display font-bold text-[17px] leading-tight">{profile?.username || 'Your picture'}</div>
          <div className="text-[13px] text-graphite/60 mt-0.5">{shown.photo ? 'Your photo' : shown.avatar ? (list.find((a) => a.id === shown.avatar)?.name || 'Your avatar') : 'Choose a picture or an avatar'}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()} disabled={busy} data-testid="avatar-upload" className="press bg-cobalt text-white font-bold rounded-full px-5 py-2.5 text-sm disabled:opacity-50">Upload a photo</button>
        {(profile?.photo || profile?.avatar) && (
          <button type="button" onClick={() => save({ avatar: null, photo: null })} disabled={busy} className="press border-2 border-line bg-white font-bold rounded-full px-5 py-2.5 text-sm disabled:opacity-50">Remove</button>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} data-testid="avatar-file" />
      </div>
      {error && <p className="text-sm text-rose mb-3" role="alert">{error}</p>}
      <div className="text-[12px] font-bold uppercase tracking-wider text-graphite/45 mb-2">Or pick an avatar</div>
      <div className={`grid grid-cols-4 sm:grid-cols-5 gap-2.5 ${compact ? 'max-h-[340px]' : 'max-h-[420px]'} overflow-y-auto pr-1`} data-testid="avatar-grid">
        {list.map((a) => {
          const on = shown.avatar === a.id && !shown.photo
          return (
            <button
              key={a.id}
              type="button"
              disabled={busy}
              onClick={() => pickAvatar(a)}
              aria-pressed={on}
              aria-label={a.name}
              data-testid={`avatar-${a.id}`}
              className={`press avatar-tile rounded-2xl p-1.5 flex flex-col items-center border-2 transition-colors ${on ? 'border-mint bg-mint-pale' : 'border-transparent hover:border-cobalt/40 hover:bg-cobalt-pale'}`}
            >
              <Avatar avatar={a.id} size={60} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
