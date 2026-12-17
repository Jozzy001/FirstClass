// Small per-student settings kept on the device (flashcard progress, planner choices).
// Wrapped so a phone with storage switched off just forgets them instead of breaking the page.
export function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const v = JSON.parse(raw)
    return v && typeof v === 'object' ? v : fallback
  } catch {
    return fallback
  }
}
export function writeJson(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable: nothing is remembered */ }
}
