// Turns a photo from the camera or gallery into a small square picture (96 x 96, about 4 KB) that is saved on the
// student's own profile. No separate file storage is needed, and big photos never slow the app down.

const SIZE = 96
export const MAX_PHOTO_CHARS = 9000

/** Works out the square crop for a picture of w x h. */
export function squareCrop(w, h) {
  const side = Math.min(w, h)
  return { sx: Math.floor((w - side) / 2), sy: Math.floor((h - side) / 2), side }
}

function load(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')) }
    img.src = url
  })
}

/** Returns a data URL, or throws an Error with a message that can be shown to the student. */
export async function photoFromFile(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Please choose a photo (JPG or PNG).')
  if (file.size > 15 * 1024 * 1024) throw new Error('That photo is too large. Choose one under 15 MB.')
  let img
  try { img = await load(file) } catch { throw new Error('We could not read that photo. Try another one.') }
  const { sx, sy, side } = squareCrop(img.naturalWidth || img.width, img.naturalHeight || img.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE)
  for (const q of [0.72, 0.6, 0.5, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length <= MAX_PHOTO_CHARS) return url
  }
  throw new Error('That photo is too detailed to shrink. Try a simpler one.')
}
