// Flashcard scheduling (Leitner boxes). A card sits in box 1 to 5. Knowing it moves it up a box and it comes back
// later; missing it drops it to box 1 and it comes back straight away. Pure functions: the screen does the saving.

export const BOX_DAYS = [1, 2, 4, 8, 16] // days until a card in box 1..5 is due again
const DAY = 86400000

/** rec = { box, due (ms) } or undefined for a card never seen. */
export function review(rec, knew, now = Date.now()) {
  const box = knew ? Math.min(5, (rec && rec.box ? rec.box : 0) + 1) : 1
  return { box, due: knew ? now + BOX_DAYS[box - 1] * DAY : now }
}

export const isDue = (rec, now = Date.now()) => !!rec && rec.due <= now

/** The cards to study now: every due card first (oldest due first), then up to newLimit cards never seen. */
export function buildQueue(ids, records, now = Date.now(), newLimit = 10) {
  const due = ids.filter((id) => isDue(records[id], now)).sort((a, b) => records[a].due - records[b].due)
  const fresh = ids.filter((id) => !records[id]).slice(0, newLimit)
  return [...due, ...fresh]
}

export function summarize(ids, records, now = Date.now()) {
  let due = 0, fresh = 0, learned = 0
  for (const id of ids) {
    const r = records[id]
    if (!r) fresh += 1
    else if (r.due <= now) due += 1
    if (r && r.box >= 4) learned += 1
  }
  return { total: ids.length, due, fresh, learned }
}
