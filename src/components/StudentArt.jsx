import React from 'react'

// Original flat illustrations of students, drawn as SVG so they stay sharp on any phone and cost almost nothing to load.
const C = { cobalt: '#2451E0', deep: '#17348C', pale: '#E6ECFD', flame: '#E0562A', fpale: '#FBE7DE', mint: '#0F9E72', mpale: '#DEF3EA', ink: '#14171C', paper: '#FAFAF8', line: '#E6E3D9', rose: '#D1315B' }
const SKIN = { a: '#7A4A2B', b: '#9C6A43', c: '#5B3A24', d: '#B07A4F' }

// A head with one of a few hair styles.
function Head({ x, y, r = 22, skin, hair = 'short', color = '#1B1B1B', glasses = false, wrap = null }) {
  return (
    <g>
      {hair === 'puff' && <circle cx={x} cy={y - r * 0.55} r={r * 1.12} fill={color} />}
      {hair === 'braids' && <>
        <rect x={x - r * 1.05} y={y - r * 0.2} width={r * 0.38} height={r * 1.9} rx={r * 0.19} fill={color} />
        <rect x={x + r * 0.67} y={y - r * 0.2} width={r * 0.38} height={r * 1.9} rx={r * 0.19} fill={color} />
      </>}
      <rect x={x - r * 0.28} y={y + r * 0.7} width={r * 0.56} height={r * 0.7} fill={skin} />
      <circle cx={x} cy={y} r={r} fill={skin} />
      {hair === 'short' && <path d={`M${x - r} ${y - r * 0.15} Q${x - r * 0.95} ${y - r * 1.2} ${x} ${y - r * 1.12} Q${x + r * 0.95} ${y - r * 1.2} ${x + r} ${y - r * 0.15} Q${x + r * 0.6} ${y - r * 0.6} ${x} ${y - r * 0.62} Q${x - r * 0.6} ${y - r * 0.6} ${x - r} ${y - r * 0.15}Z`} fill={color} />}
      {hair === 'puff' && <path d={`M${x - r * 0.95} ${y - r * 0.1} Q${x} ${y - r * 0.95} ${x + r * 0.95} ${y - r * 0.1} Q${x} ${y - r * 0.55} ${x - r * 0.95} ${y - r * 0.1}Z`} fill={color} />}
      {hair === 'braids' && <path d={`M${x - r} ${y} Q${x - r} ${y - r * 1.15} ${x} ${y - r * 1.12} Q${x + r} ${y - r * 1.15} ${x + r} ${y} Q${x + r * 0.5} ${y - r * 0.55} ${x} ${y - r * 0.6} Q${x - r * 0.5} ${y - r * 0.55} ${x - r} ${y}Z`} fill={color} />}
      {hair === 'wrap' && <path d={`M${x - r * 1.05} ${y + r * 0.1} Q${x - r * 1.05} ${y - r * 1.3} ${x} ${y - r * 1.25} Q${x + r * 1.05} ${y - r * 1.3} ${x + r * 1.05} ${y + r * 0.1} Q${x + r * 0.5} ${y - r * 0.5} ${x} ${y - r * 0.5} Q${x - r * 0.5} ${y - r * 0.5} ${x - r * 1.05} ${y + r * 0.1}Z`} fill={wrap || C.flame} />}
      <circle cx={x - r * 0.36} cy={y + r * 0.05} r={r * 0.07} fill={C.ink} />
      <circle cx={x + r * 0.36} cy={y + r * 0.05} r={r * 0.07} fill={C.ink} />
      <path d={`M${x - r * 0.3} ${y + r * 0.42} Q${x} ${y + r * 0.62} ${x + r * 0.3} ${y + r * 0.42}`} stroke={C.ink} strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
      {glasses && <g stroke={C.ink} strokeWidth={r * 0.07} fill="none"><circle cx={x - r * 0.36} cy={y + r * 0.05} r={r * 0.24} /><circle cx={x + r * 0.36} cy={y + r * 0.05} r={r * 0.24} /><path d={`M${x - r * 0.12} ${y + r * 0.05}h${r * 0.24}`} /></g>}
    </g>
  )
}

const Frame = ({ bg, children, label }) => (
  <svg viewBox="0 0 400 300" className="w-full h-auto block" role="img" aria-label={label}>
    <rect width="400" height="300" fill={bg} />
    {children}
  </svg>
)

// 1. A student at a desk with a laptop
export function StudyingArt() {
  return (
    <Frame bg={C.pale} label="A student studying at a desk with a laptop and books">
      <rect x="0" y="236" width="400" height="64" fill="#D5DEF7" />
      <circle cx="330" cy="70" r="34" fill="#fff" opacity=".7" /><path d="M330 36v68M296 70h68" stroke={C.pale} strokeWidth="3" />
      {/* lamp */}
      <path d="M92 214V150l36-24" stroke={C.ink} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M118 118l28 14-8 20z" fill={C.flame} /><rect x="76" y="212" width="32" height="8" rx="4" fill={C.ink} />
      <path d="M142 152l-6 50h40z" fill="#FFE9A8" opacity=".55" />
      {/* chair */}
      {/* torso and arms */}
      <path d="M206 232 Q204 176 240 168 H274 Q304 176 300 232Z" fill={C.cobalt} />
      <path d="M268 184 L318 206" stroke={C.cobalt} strokeWidth="18" strokeLinecap="round" /><circle cx="322" cy="208" r="9" fill={SKIN.a} />
      <Head x={262} y={134} skin={SKIN.a} hair="puff" />
      {/* desk */}
      <rect x="56" y="214" width="320" height="12" rx="4" fill="#6B4E37" /><rect x="76" y="226" width="10" height="74" fill="#6B4E37" /><rect x="346" y="226" width="10" height="74" fill="#6B4E37" />
      {/* laptop */}
      <path d="M300 212 L330 158 L386 158 L386 212Z" fill="#2A2F3A" />
      <path d="M312 204l22-40h46v40z" fill="#3B4252" /><rect x="344" y="176" width="28" height="4" rx="2" fill={C.cobalt} /><rect x="344" y="186" width="20" height="4" rx="2" fill={C.mint} /><rect x="344" y="196" width="24" height="4" rx="2" fill={C.flame} />
      <rect x="288" y="210" width="106" height="6" rx="3" fill="#C9CEDB" />
      {/* books and mug */}
      <rect x="110" y="196" width="76" height="18" rx="2" fill={C.flame} /><rect x="116" y="180" width="64" height="16" rx="2" fill={C.mint} /><rect x="122" y="166" width="54" height="14" rx="2" fill={C.deep} />
      <rect x="190" y="198" width="22" height="16" rx="3" fill="#fff" stroke={C.ink} strokeWidth="2" /><path d="M212 202h6a4 4 0 010 9h-6" stroke={C.ink} strokeWidth="2" fill="none" />
    </Frame>
  )
}

// 2. Three students studying together
export function GroupStudyArt() {
  return (
    <Frame bg={C.mpale} label="Three students studying together around a table">
      <circle cx="60" cy="60" r="26" fill="#fff" opacity=".6" /><circle cx="350" cy="52" r="16" fill="#fff" opacity=".6" />
      {/* left student */}
      <path d="M40 250 Q36 168 90 160 H140 Q170 170 166 250Z" fill={C.flame} />
      <Head x={112} y={118} skin={SKIN.b} hair="braids" />
      {/* right student */}
      <path d="M236 250 Q232 168 270 160 H330 Q366 170 362 250Z" fill={C.deep} />
      <Head x={300} y={118} skin={SKIN.c} hair="short" glasses />
      {/* middle student, in front */}
      <path d="M138 270 Q134 190 188 182 H228 Q268 190 262 270Z" fill={C.cobalt} />
      <Head x={208} y={142} skin={SKIN.d} hair="wrap" wrap={C.rose} />
      {/* table */}
      <ellipse cx="200" cy="236" rx="190" ry="26" fill="#6B4E37" /><ellipse cx="200" cy="230" rx="190" ry="24" fill="#8A6A4D" />
      {/* open book, laptop, papers */}
      <path d="M150 226 L196 216 L196 236 L150 242Z" fill="#fff" /><path d="M244 226 L196 216 L196 236 L244 242Z" fill="#F1F0EA" /><path d="M196 216v20" stroke={C.line} strokeWidth="2" />
      <rect x="258" y="212" width="52" height="30" rx="3" fill="#3B4252" transform="rotate(-6 284 227)" />
      <rect x="62" y="218" width="46" height="26" rx="2" fill="#fff" transform="rotate(8 85 231)" /><path d="M70 226h30M70 232h24" stroke={C.cobalt} strokeWidth="2" transform="rotate(8 85 231)" />
      {/* idea bulb */}
      <circle cx="208" cy="82" r="13" fill="#FFD84D" /><rect x="202" y="94" width="12" height="7" rx="2" fill={C.ink} /><path d="M208 56v-8M186 64l-6-5M230 64l6-5" stroke="#FFD84D" strokeWidth="3" strokeLinecap="round" />
    </Frame>
  )
}

// 3. A graduate with a certificate and flying caps
export function GraduationArt() {
  const cap = (x, y, rot) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M-22 0 L0 -10 L22 0 L0 10Z" fill={C.ink} /><path d="M-11 5v10q11 6 22 0V5" fill="#2A2F3A" /><path d="M0 0l16 6v14" stroke={C.flame} strokeWidth="2.5" fill="none" /><circle cx="16" cy="22" r="3" fill={C.flame} />
    </g>
  )
  const dots = [[40, 60, C.flame], [90, 110, C.mint], [330, 70, C.cobalt], [360, 130, C.flame], [60, 190, C.cobalt], [340, 200, C.mint], [150, 50, C.rose], [260, 40, C.mint], [300, 120, C.rose]]
  return (
    <Frame bg={C.fpale} label="A graduate in a gown holding a certificate, with caps thrown in the air">
      {dots.map(([x, y, c], i) => <rect key={i} x={x} y={y} width="9" height="9" rx="2" fill={c} transform={`rotate(${i * 27} ${x} ${y})`} />)}
      {cap(88, 70, -24)}{cap(330, 46, 18)}{cap(58, 158, 32)}
      <rect x="0" y="262" width="400" height="38" fill="#F3CDBC" />
      {/* gown */}
      <path d="M130 280 Q124 178 170 166 H234 Q280 178 270 280Z" fill={C.deep} />
      <path d="M170 166 L200 214 L234 166" fill="#fff" opacity=".9" /><path d="M186 166 L200 232 L216 166" fill={C.flame} />
      {/* raised arm and certificate */}
      <path d="M250 186 L300 130" stroke={C.deep} strokeWidth="22" strokeLinecap="round" /><circle cx="304" cy="124" r="11" fill={SKIN.a} />
      <path d="M150 190 L112 232" stroke={C.deep} strokeWidth="22" strokeLinecap="round" /><circle cx="108" cy="238" r="11" fill={SKIN.a} />
      <rect x="84" y="214" width="64" height="18" rx="9" fill="#fff" stroke={C.line} strokeWidth="2" transform="rotate(-18 116 223)" /><rect x="110" y="214" width="8" height="18" fill={C.flame} transform="rotate(-18 116 223)" />
      <Head x={202} y={128} skin={SKIN.a} hair="short" r={26} />
      {/* cap on head */}
      <g transform="translate(202 96)"><path d="M-34 0 L0 -15 L34 0 L0 15Z" fill={C.ink} /><path d="M-18 6v14q18 8 36 0V6" fill="#2A2F3A" /><path d="M0 0l26 10v26" stroke={C.flame} strokeWidth="3" fill="none" /><circle cx="26" cy="38" r="4" fill={C.flame} /></g>
    </Frame>
  )
}

// 4. A student learning on a phone
export function PhoneLearnerArt() {
  return (
    <Frame bg="#EEF1FB" label="A student with a backpack and headphones learning on a phone">
      <rect x="0" y="244" width="400" height="56" fill="#DCE2F5" />
      {/* building */}
      <rect x="236" y="70" width="140" height="176" fill="#C9D2F0" /><rect x="252" y="90" width="22" height="28" fill="#fff" /><rect x="288" y="90" width="22" height="28" fill="#fff" /><rect x="324" y="90" width="22" height="28" fill="#fff" /><rect x="252" y="134" width="22" height="28" fill="#fff" /><rect x="288" y="134" width="22" height="28" fill="#fff" /><rect x="324" y="134" width="22" height="28" fill="#fff" /><rect x="288" y="190" width="30" height="56" fill={C.deep} />
      {/* tree */}
      <rect x="44" y="176" width="10" height="70" fill="#6B4E37" /><circle cx="49" cy="160" r="38" fill={C.mint} /><circle cx="28" cy="180" r="24" fill="#0C8A63" />
      {/* backpack */}
      <rect x="116" y="150" width="46" height="74" rx="14" fill={C.flame} /><rect x="124" y="190" width="30" height="22" rx="6" fill="#C84519" />
      {/* legs */}
      <rect x="152" y="212" width="16" height="36" fill={C.ink} /><rect x="176" y="212" width="16" height="36" fill={C.ink} /><rect x="146" y="244" width="28" height="9" rx="4" fill="#fff" stroke={C.ink} strokeWidth="2" /><rect x="174" y="244" width="28" height="9" rx="4" fill="#fff" stroke={C.ink} strokeWidth="2" />
      {/* body */}
      <path d="M140 218 Q136 160 170 152 H196 Q228 160 220 218Z" fill={C.cobalt} />
      <Head x={183} y={118} skin={SKIN.b} hair="short" r={24} />
      {/* headphones */}
      <path d="M156 114 Q183 76 210 114" stroke={C.ink} strokeWidth="5" fill="none" /><rect x="150" y="108" width="11" height="22" rx="5" fill={C.ink} /><rect x="205" y="108" width="11" height="22" rx="5" fill={C.ink} />
      {/* arm and phone */}
      <path d="M200 170 L238 156" stroke={C.cobalt} strokeWidth="18" strokeLinecap="round" /><circle cx="244" cy="153" r="8" fill={SKIN.b} />
      <rect x="236" y="106" width="34" height="58" rx="6" fill={C.ink} /><rect x="240" y="112" width="26" height="46" rx="3" fill="#fff" /><rect x="243" y="116" width="20" height="8" rx="2" fill={C.cobalt} /><rect x="243" y="128" width="20" height="4" rx="2" fill={C.line} /><rect x="243" y="136" width="14" height="4" rx="2" fill={C.line} /><circle cx="253" cy="148" r="5" fill={C.mint} />
    </Frame>
  )
}
