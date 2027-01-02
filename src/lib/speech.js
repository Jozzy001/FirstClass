// Audio reading for lessons. It uses the voices already on the student's phone, so it costs nothing, needs no
// internet once the lesson is open, and every part of every lesson can be read aloud.
//
// Two jobs live here:
//  1. prepareText / toChunks: turn lesson text into clean, speakable sentences. Punctuation is respected:
//     a full stop ends a sentence, "?" and "!" keep their tone, commas / semicolons / dashes / brackets become pauses,
//     and things a voice reads badly (e.g., "Mr.", "%", "₦1,500", "Mark 4:35-41") are written out in words.
//  2. createReader: plays the sentences one by one, with pause, resume, skip and speed.

const ABBR = [
  [/\be\.g\./gi, 'for example,'], [/\bi\.e\./gi, 'that is,'], [/\betc\./gi, 'et cetera'], [/\bvs\.?(?=\s)/gi, 'versus'],
  [/\bMr\./g, 'Mister'], [/\bMrs\./g, 'Missus'], [/\bMs\./g, 'Miss'], [/\bDr\./g, 'Doctor'], [/\bProf\./g, 'Professor'],
  [/\bSt\./g, 'Saint'], [/\bNo\.\s?(?=\d)/g, 'Number '], [/\bApprox\./gi, 'approximately'], [/\bca\.\s?(?=\d)/g, 'around '],
  [/\bfig\.\s?(?=\d)/gi, 'figure '], [/\bQ(?=\d)/g, 'Question ']
]

export function prepareText(input) {
  let t = String(input == null ? '' : input)
  t = t.replace(/\*\*/g, '').replace(/`/g, '').replace(/[▸►•▪]/g, ' ')
  for (const [re, to] of ABBR) t = t.replace(re, to)
  // Bible references: "Mark 4:35-41" -> "Mark 4, verses 35 to 41"
  t = t.replace(/([A-Za-z])\s(\d{1,3}):(\d{1,3})\s?[-–—]\s?(\d{1,3}):(\d{1,3})/g, '$1 $2, verse $3, to chapter $4, verse $5')
  t = t.replace(/([A-Za-z])\s(\d{1,3}):(\d{1,3})(?:\s?[-–—]\s?(\d{1,3}))?/g, (m, a, ch, v1, v2) => `${a} ${ch}, verse${v2 ? 's' : ''} ${v1}${v2 ? ` to ${v2}` : ''}`)
  t = t.replace(/₦\s?([\d][\d,]*(?:\.\d+)?)/g, '$1 naira').replace(/\bNGN\s?([\d][\d,]*)/g, '$1 naira')
  t = t.replace(/(\d)\s?%/g, '$1 percent').replace(/&/g, ' and ')
  t = t.replace(/\s*[→⇒]\s*/g, ', ').replace(/\s+[—–]\s+|\s*—\s*/g, ', ').replace(/\s-\s/g, ', ')
  t = t.replace(/[“”"]/g, '').replace(/[‘’](?=\w)|(?<=\w)[’]/g, "'").replace(/[()\[\]]/g, ', ')
  t = t.replace(/…|\.{3}/g, ', ')
  t = t.replace(/\s+,/g, ',').replace(/,(\s*,)+/g, ',').replace(/,\s*([.!?])/g, '$1').replace(/^[,\s]+/, '').replace(/\s+/g, ' ').trim()
  return t
}

// Sentences end at . ! ? when followed by a space (so 3.5 and e.g. stay whole). Long ones are cut at ; : or ,
export function toChunks(input, max = 200) {
  const t = prepareText(input)
  if (!t) return []
  const sentences = t.match(/.+?(?:[.!?]+["')\]]*(?=\s|$)|$)/gs) || [t]
  const out = []
  for (const raw of sentences) {
    const s = raw.trim()
    if (!s) continue
    if (s.length <= max) { out.push(s); continue }
    let rest = s
    while (rest.length > max) {
      let cut = Math.max(rest.lastIndexOf('; ', max), rest.lastIndexOf(': ', max))
      if (cut < max * 0.4) cut = rest.lastIndexOf(', ', max)
      if (cut < max * 0.4) cut = rest.lastIndexOf(' ', max)
      if (cut <= 0) cut = max
      out.push(rest.slice(0, cut + 1).trim())
      rest = rest.slice(cut + 1).trim()
    }
    if (rest) out.push(rest)
  }
  return out.filter((c) => /[A-Za-z0-9]/.test(c))
}

// How each kind of text is read. The whole part is studied BEFORE the first word is spoken: we know which lines
// are the heading, narration, someone speaking in quotes, the key points and the worked example, and give each its own
// pace and pitch. Sentences are joined into long flowing passages, so the voice does not stop and restart at every full stop
// (each stop-and-restart is what makes a phone voice sound choppy). Question marks and exclamations inside a passage keep
// their natural tone because the voice sees the punctuation.
const STYLE = {
  heading: { rate: 0.92, pitch: 0.95, pause: 800 },
  body: { rate: 1, pitch: 1, pause: 450 },
  quote: { rate: 0.97, pitch: 1.07, pause: 120 },
  points: { rate: 0.93, pitch: 1, pause: 600 },
  example: { rate: 0.95, pitch: 1, pause: 600 },
  closing: { rate: 0.95, pitch: 1.03, pause: 0 }
}
const JOIN_MAX = 230

function joinChunks(chunks, max = JOIN_MAX) {
  const out = []
  for (const c of chunks) {
    const last = out[out.length - 1]
    if (last && last.length + 1 + c.length <= max) out[out.length - 1] = `${last} ${c}`
    else out.push(c)
  }
  return out
}

/** units: [{ id, text, kind?, pause? }] -> flat queue of { unit, id, text, rate, pitch, pause, last } */
export function buildQueue(units) {
  const q = []
  units.forEach((u, ui) => {
    const base = STYLE[u.kind] || STYLE.body
    // Separate narration from spoken dialogue so speech can sound different from the narrator.
    const parts = String(u.text == null ? '' : u.text).split(/(“[^”]{2,}”|"[^"]{2,}")/).filter((x) => x && x.trim())
    const segs = []
    for (const part of parts) {
      const quoted = /^[“"]/.test(part) && /[”"]$/.test(part)
      const chunks = joinChunks(toChunks(part))
      chunks.forEach((text) => segs.push({ text, st: quoted && u.kind !== 'heading' ? STYLE.quote : base }))
    }
    segs.forEach((sg, i) => {
      const last = i === segs.length - 1
      q.push({ unit: ui, id: u.id, text: sg.text, rate: sg.st.rate, pitch: sg.st.pitch, last, pause: last ? (u.pause ?? base.pause) : Math.min(sg.st.pause, 150) })
    })
  })
  return q
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined'

const PREFER = ['en-NG', 'en-GB', 'en-ZA', 'en-AU', 'en-US', 'en']
export function englishVoices() {
  if (!speechSupported()) return []
  const vs = window.speechSynthesis.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang))
  const rank = (v) => { const i = PREFER.findIndex((p) => v.lang.replace('_', '-').toLowerCase().startsWith(p.toLowerCase())); return i < 0 ? 99 : i }
  return vs.sort((a, b) => rank(a) - rank(b) || (b.localService ? 1 : 0) - (a.localService ? 1 : 0) || a.name.localeCompare(b.name))
}

/** A small player. Pausing stops and remembers the sentence, because pause() is unreliable on Android. */
export function createReader({ queue, getVoice, getRate, onState, onUnit }) {
  let i = 0
  let gen = 0
  let state = 'idle'
  let timer = null
  const set = (s) => { state = s; onState && onState(s, i) }
  function stopSpeaking() { gen++; clearTimeout(timer); try { window.speechSynthesis.cancel() } catch { /* ignore */ } }
  function speak() {
    if (i >= queue.length) { i = 0; set('idle'); onUnit && onUnit(null); return }
    const item = queue[i]
    const my = ++gen
    onUnit && onUnit(item.id)
    const u = new window.SpeechSynthesisUtterance(item.text)
    const v = getVoice && getVoice()
    if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-GB'
    u.rate = (getRate ? getRate() : 1) * (item.rate || 1)
    u.pitch = item.pitch || 1
    const next = () => { if (my !== gen) return; i += 1; timer = setTimeout(() => { if (my === gen) speak() }, item.pause) }
    u.onend = next
    u.onerror = (e) => { if (my !== gen) return; if (e.error === 'interrupted' || e.error === 'canceled') return; next() }
    window.speechSynthesis.speak(u)
  }
  return {
    play() { if (!queue.length) return; stopSpeaking(); set('playing'); speak() },
    pause() { if (state !== 'playing') return; stopSpeaking(); set('paused') },
    stop() { stopSpeaking(); i = 0; set('idle'); onUnit && onUnit(null) },
    restart() { if (state === 'playing') { stopSpeaking(); speak() } },
    skip(delta) {
      if (!queue.length) return
      const cur = queue[Math.min(i, queue.length - 1)].unit
      let target = cur + delta
      if (delta < 0 && queue[i] && i > 0 && queue[i - 1].unit === cur) target = cur // first press goes to the start of this paragraph
      target = Math.max(0, Math.min(queue[queue.length - 1].unit, target))
      const idx = queue.findIndex((q) => q.unit >= target)
      i = idx < 0 ? 0 : idx
      if (state === 'playing') { stopSpeaking(); speak() } else { set(state); onUnit && onUnit(queue[i].id) }
    },
    get state() { return state }
  }
}
