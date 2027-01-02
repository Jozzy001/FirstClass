import React from 'react'
import { avatarById, avatarSrc } from '../data/avatars.js'

// One person picture, used everywhere a student appears: a photo they uploaded, a picture avatar,
// or (if they chose neither) a coloured circle with their first letter.
export default function Avatar({ profile, avatar, photo, name, size = 40, ring = false, className = '' }) {
  const photoSrc = photo !== undefined ? photo : profile?.photo
  const avatarId = avatar !== undefined ? avatar : profile?.avatar
  const label = name !== undefined ? name : profile?.username
  const box = { width: size, height: size, minWidth: size }
  const ringCls = ring ? 'ring-2 ring-white' : ''
  if (photoSrc) {
    return <img src={photoSrc} alt="" width={size} height={size} style={box} className={`rounded-full object-cover bg-paper-2 ${ringCls} ${className}`} />
  }
  const a = avatarById(avatarId)
  if (a) {
    return <img src={avatarSrc(a)} alt="" width={size} height={size} loading="lazy" decoding="async" style={box} className={`rounded-full object-cover bg-paper-2 ${ringCls} ${className}`} />
  }
  const letter = String(label || '?').trim().charAt(0).toUpperCase() || '?'
  return (
    <span style={{ ...box, fontSize: size * 0.44 }} className={`rounded-full inline-flex items-center justify-center font-display font-extrabold bg-cobalt text-white ${ringCls} ${className}`} aria-hidden="true">{letter}</span>
  )
}
