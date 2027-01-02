// 90 picture avatars (files in public/avatars) plus one crown avatar that only the admin can use.
export const AVATARS = Array.from({ length: 90 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0')
  return { id: `av${n}`, name: `Avatar ${i + 1}`, file: `avatars/av${n}.webp` }
})
export const ADMIN_AVATAR = { id: 'crown', name: 'Admin crown', file: 'avatars/crown.webp', adminOnly: true }

export const AVATAR_IDS = AVATARS.map((a) => a.id)
export const avatarById = (id) => (id === ADMIN_AVATAR.id ? ADMIN_AVATAR : AVATARS.find((a) => a.id === id) || null)
export const avatarSrc = (a) => `${import.meta.env.BASE_URL}${a.file}`
