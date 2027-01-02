import React from 'react'
import { SUBJECT_LOOK } from '../data/jambSubjects.js'

// The picture at the top of every part of a lesson.
//  - When the part has a real diagram, the diagram is the picture (it explains the idea).
//  - Otherwise a banner with a picture that matches the topic title. It sets the scene; it does not explain.

const WORDS = [
  [/budget|cost|price|money|profit|revenue|income|capital|fund|finance|bank|tax|loan|interest/i, '💰'],
  [/market|trade|sale|sell|buy|demand|supply|commerce|retail|shop/i, '🛒'],
  [/account|ledger|journal|balance|audit|book.?keep|trial/i, '🧾'],
  [/manage|leader|plan|organi[sz]|control|motivat|team|staff|human/i, '🧭'],
  [/law|court|legal|contract|right|govern|constitution|state|vote|elect|parliament|democra/i, '⚖️'],
  [/cell|bio|plant|animal|organism|gene|evolution|ecolog|disease|blood|heart|digest|respir/i, '🧬'],
  [/chem|acid|base|salt|reaction|element|atom|molecul|bond|periodic|mole|oxid/i, '🧪'],
  [/force|motion|energy|power|electric|current|wave|light|sound|heat|magnet|gravity|velocity/i, '⚡'],
  [/equation|algebra|function|graph|number|fraction|ratio|percent|geometry|angle|triangle|circle|sequence|probab|statist|matri/i, '📐'],
  [/word|grammar|sentence|essay|vocab|verb|noun|tense|comprehension|poem|novel|drama|prose/i, '📝'],
  [/computer|data|software|program|network|internet|digital|code/i, '💻'],
  [/business|firm|company|enterprise|organisation|partnership|cooperative/i, '🏢'],
  [/environment|climate|weather|soil|water|land|resource|agric|farm|crop/i, '🌍'],
  [/church|god|bible|faith|prayer|christ|jesus|moses|israel|paul|prophet/i, '✝️'],
  [/history|war|colonial|independence|empire|ancient|century/i, '📜'],
  [/health|nurs|medic|drug|nutrition|hygiene/i, '🩺'],
  [/engineer|machine|design|build|construct|material/i, '🛠️'],
]
const PALETTE = [['#5B3DF5', '#8B5CFF'], ['#0EA5E9', '#38BDF8'], ['#10B981', '#34D399'], ['#F59E0B', '#FBBF24'], ['#EF4444', '#FB7185'], ['#14B8A6', '#2DD4BF'], ['#6366F1', '#818CF8'], ['#EC4899', '#F472B6'], ['#F97316', '#FB923C']]

export function emojiFor(title, fallback = '📖') {
  const t = String(title || '')
  for (const [re, e] of WORDS) if (re.test(t)) return e
  return fallback
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
export function colourFor(code) {
  const look = SUBJECT_LOOK[code]
  if (look) return [look.from, look.to]
  return PALETTE[hash(String(code || 'x')) % PALETTE.length]
}

export default function TopicBanner({ code, title, figure, index = 0 }) {
  if (figure) {
    return (
      <figure className="my-5 topic-figure" data-testid="lesson-figure">
        <div className="overflow-x-auto rounded-2xl border-2 border-line bg-white shadow-card" data-testid="figure-scroll">
          <img src={`${import.meta.env.BASE_URL}figures/${figure.file}`} alt={figure.alt} className="block w-full min-w-[640px] sm:min-w-0 sm:max-w-xl sm:mx-auto" />
        </div>
        <p className="text-[12px] text-graphite/50 text-center mt-1.5 sm:hidden">Swipe sideways to see the whole diagram</p>
        {figure.caption && <figcaption className="text-[13px] text-graphite/60 text-center mt-1">{figure.caption}</figcaption>}
      </figure>
    )
  }
  const [a, b] = colourFor(code)
  const emoji = emojiFor(title)
  return (
    <div className="topic-banner relative overflow-hidden rounded-2xl my-5 h-[120px] sm:h-[140px] flex items-center justify-center" style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }} data-testid="topic-banner" role="img" aria-label={title}>
      <span className="absolute -left-6 -top-8 w-32 h-32 rounded-full bg-white/15" aria-hidden="true" />
      <span className="absolute right-4 -bottom-10 w-36 h-36 rounded-full bg-white/10" aria-hidden="true" />
      <span className="absolute right-[18%] top-3 w-3 h-3 rounded-full bg-white/50 ping-ring" aria-hidden="true" />
      <span className="banner-float text-[58px] sm:text-[66px] drop-shadow-lg relative" style={{ animationDelay: `${(index % 4) * 0.3}s` }} aria-hidden="true">{emoji}</span>
    </div>
  )
}
