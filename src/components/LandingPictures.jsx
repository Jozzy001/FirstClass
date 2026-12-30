import React from 'react'
import { Link } from 'react-router-dom'
import Reveal from './Reveal.jsx'
import { FACULTIES } from '../data/faculties.js'
import { StudyingArt, GroupStudyArt, GraduationArt, PhoneLearnerArt } from './StudentArt.jsx'

// A real photo, with the drawing as a fallback if the file ever fails to load.
function Photo({ name, alt, ratio = 'aspect-[3/2]', pos = 'object-center', fallback }) {
  const [failed, setFailed] = React.useState(false)
  if (failed) return fallback
  return (
    <img src={`/landing/people/${name}.webp`} alt={alt} loading="lazy" decoding="async"
      onError={() => setFailed(true)} className={`w-full ${ratio} object-cover ${pos}`} data-testid={`photo-${name}`} />
  )
}

function Head({ kicker, title, text }) {
  return (
    <Reveal className="max-w-[640px] mb-9">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">{kicker}</div>
      <h2 className="font-display text-2xl sm:text-[28px] font-semibold -tracking-wide leading-tight">{title}</h2>
      {text && <p className="text-[15.5px] text-graphite/65 mt-3 leading-relaxed">{text}</p>}
    </Reveal>
  )
}

// ---------------------------------------------------------------- the road from 100 level up
const LEVELS = [100, 200, 300, 400, 500, 600]

export function LevelJourney() {
  return (
    <section className="px-5 sm:px-7 py-16 sm:py-20" data-testid="level-journey">
      <div className="max-w-[1120px] mx-auto">
        <Head kicker="University: level by level" title="Start at your level. Pass your exams. Move up." text="Study each course at your own pace, pass a test after every topic, then write the course exam. Clear them all and you are promoted." />
        <div className="grid md:grid-cols-[1.25fr_1fr] gap-5 items-stretch">
          <Reveal className="bg-white border border-line rounded-2xl p-6 sm:p-8">
            <div className="relative">
              <div className="absolute left-[8%] right-[8%] top-[23px] h-1 bg-line rounded" aria-hidden="true" />
              <ol className="relative grid grid-cols-6 text-center">
                {LEVELS.map((l, i) => (
                  <li key={l}>
                    <div className={`mx-auto w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-display font-semibold text-[12px] sm:text-[13px] border-2 ${i === 0 ? 'bg-cobalt text-white border-cobalt' : 'bg-paper-2 text-graphite/45 border-line'}`}>{l}</div>
                    <div className={`mt-2.5 text-[11px] sm:text-xs font-medium leading-tight ${i === 0 ? 'text-cobalt' : 'text-graphite/45'}`}>{i === 0 ? 'Open now' : 'Coming soon'}</div>
                  </li>
                ))}
              </ol>
            </div>
            <p className="text-xs text-graphite/55 mt-4">Most programmes end at 400 or 500 level. Six-year programmes, such as Medicine and Dentistry, go up to 600.</p>
            <div className="grid sm:grid-cols-3 gap-3 mt-6">
              {[
                ['Topic test', 'Every topic ends with a test. Pass it with 50% to finish the topic.'],
                ['Course exam', 'Finish all the topics and the exam opens. Retake it as often as you need. Your best score counts.'],
                ['Promotion', 'Pass every course and move up a level, with your GPA saved.']
              ].map(([t, b]) => (
                <div key={t} className="bg-paper-2 rounded-xl p-4">
                  <div className="font-display text-[15px] font-semibold mb-1">{t}</div>
                  <div className="text-sm text-graphite/65 leading-relaxed">{b}</div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={120} className="rounded-2xl overflow-hidden border border-line">
            <Photo name="grad" alt="A smiling graduate in a black gown holding her cap" ratio="aspect-[3/4]" pos="object-top" fallback={<GraduationArt />} />
            <div className="bg-white p-4 text-sm text-graphite/70">…and one day, graduate. Certificates and degrees are planned for later.</div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- students, in photos
export function StudentPictures() {
  const items = [
    [<Photo key="a" name="library" alt="A student picking a book from a library shelf" fallback={<StudyingArt />} />, 'Study on your own', 'Quiet hours, your pace, your phone or laptop.'],
    [<Photo key="b" name="pair" alt="Two students studying together from a notebook" fallback={<GroupStudyArt />} />, 'Challenge your friends', 'Answer 10 questions, send the link on WhatsApp, and see who scores higher.'],
    [<Photo key="c" name="laptop" alt="A student studying on a laptop with a phone beside her" fallback={<PhoneLearnerArt />} />, 'Learn anywhere', 'Between classes, on the bus, on a bench. Lessons work on any phone.'],
    [<Photo key="d" name="group" alt="A group of students celebrating with a high-five over their books" fallback={<GroupStudyArt />} />, 'Celebrate every pass', 'Clear a topic, clear a course, then move up together.']
  ]
  return (
    <section className="bg-paper-2 border-y border-line px-5 sm:px-7 py-16 sm:py-20" data-testid="student-pictures">
      <div className="max-w-[1120px] mx-auto">
        <Head kicker="Made for students" title="However you study, it fits" />
        <div className="grid sm:grid-cols-2 gap-4">
          {items.map(([art, t, b], i) => (
            <Reveal key={t} delay={i * 110} className="bg-white border border-line rounded-2xl overflow-hidden">
              {art}
              <div className="p-5">
                <div className="font-display text-[16px] font-semibold mb-1">{t}</div>
                <p className="text-sm text-graphite/65 leading-relaxed">{b}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- real diagrams from the lessons
const SHOTS = [
  { file: 'phy101-bk-ballistic-pendulum', course: 'PHY101', title: 'Ballistic pendulum', text: 'Momentum, then energy, in two steps.' },
  { file: 'phy102-capacitor-network', course: 'PHY102', title: 'Capacitor networks', text: 'Series and parallel, drawn out.' },
  { file: 'phy103-carnot-cycle', course: 'PHY103', title: 'The Carnot cycle', text: 'Every stage of the cycle on one chart.' },
  { file: 'phy104-dispersion', course: 'PHY104', title: 'Dispersion of light', text: 'Why a prism splits white light.' },
  { file: 'chm101-gas-laws', course: 'CHM101', title: 'The gas laws', text: 'Every formula side by side.' },
  { file: 'get101-engineer-roles', course: 'GET101', title: 'Who does what on site', text: 'The engineer and the contractor.' },
  { file: 'get101-eoq-curves', course: 'GET101', title: 'Economic order quantity', text: 'Where total cost is lowest.' },
  { file: 'mth102-integration', course: 'MTH102', title: 'Integration', text: 'How it undoes differentiation.' }
]

export function LessonGallery() {
  return (
    <section className="bg-paper-2 border-y border-line py-16 sm:py-20" data-testid="lesson-gallery">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-7">
        <Head kicker="Inside the lessons" title="Diagrams that make hard ideas click" text="Almost every lesson part has a picture, drawn for the topic. Here are a few from the first-year courses. Swipe to see more." />
      </div>
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-5 sm:px-7 pb-4 [scrollbar-width:thin]" style={{ scrollPaddingLeft: '1.25rem' }}>
        {SHOTS.map((s) => (
          <figure key={s.file} className="snap-start flex-shrink-0 w-[82%] sm:w-[400px] bg-white border border-line rounded-2xl overflow-hidden">
            <div className="bg-white p-3 h-[230px] flex items-center justify-center border-b border-line">
              <img src={`/landing/${s.file}.webp`} alt={`${s.title}: a lesson diagram from ${s.course}`} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
            </div>
            <figcaption className="p-4">
              <div className="font-mono text-[11px] text-cobalt-deep font-medium mb-0.5">{s.course}</div>
              <div className="font-display text-[15px] font-semibold">{s.title}</div>
              <div className="text-sm text-graphite/60 mt-0.5">{s.text}</div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- faculties
export function FacultiesBand() {
  return (
    <section className="bg-graphite text-white px-5 sm:px-7 py-16 sm:py-20" data-testid="faculties-band">
      <div className="max-w-[1120px] mx-auto grid md:grid-cols-[1fr_1.2fr] gap-10 items-center">
        <Reveal>
          <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">Your faculty</div>
          <h2 className="font-display text-2xl sm:text-[28px] font-semibold -tracking-wide leading-tight mb-4">Pick your faculty when you sign up</h2>
          <p className="text-[15.5px] text-white/70 leading-relaxed mb-6">
            Tell us your faculty and department and we show you a short guide to it. Courses are being added faculty by faculty, and the course library below shows what is ready today.
          </p>
          <Link to="/signup" className="press inline-block bg-flame text-white px-6 py-3.5 rounded font-medium text-sm">Start free</Link>
        </Reveal>
        <Reveal delay={120}>
          <ul className="flex flex-wrap gap-2.5" aria-label="Faculties">
            {FACULTIES.map((f) => (
              <li key={f} className="border border-white/20 rounded-full px-4 py-2 text-sm bg-white/5">{f}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- study tools, with small drawings
function CardsArt() {
  return (
    <svg viewBox="0 0 160 110" className="w-full h-[110px]" role="img" aria-label="A stack of flashcards">
      <rect x="34" y="22" width="96" height="64" rx="9" fill="#FBE7DE" stroke="#E0562A" strokeWidth="2" transform="rotate(-8 82 54)" />
      <rect x="30" y="20" width="96" height="64" rx="9" fill="#E6ECFD" stroke="#2451E0" strokeWidth="2" transform="rotate(4 78 52)" />
      <rect x="28" y="24" width="100" height="66" rx="9" fill="#fff" stroke="#14171C" strokeWidth="2" />
      <rect x="40" y="38" width="54" height="7" rx="3.5" fill="#14171C" />
      <rect x="40" y="53" width="76" height="5" rx="2.5" fill="#B9B6AA" />
      <rect x="40" y="64" width="62" height="5" rx="2.5" fill="#B9B6AA" />
      <circle cx="116" cy="75" r="9" fill="#0F9E72" /><path d="M111.5 75l3.2 3.2 5-6" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function PlannerArt() {
  const blocks = [[0, 0, '#2451E0'], [0, 1, '#E0562A'], [1, 0, '#0F9E72'], [1, 2, '#2451E0'], [2, 1, '#0F9E72'], [2, 2, '#E0562A'], [3, 0, '#E0562A'], [3, 1, '#2451E0'], [4, 2, '#0F9E72']]
  return (
    <svg viewBox="0 0 160 110" className="w-full h-[110px]" role="img" aria-label="A planner with coloured blocks">
      <rect x="14" y="12" width="132" height="88" rx="9" fill="#fff" stroke="#14171C" strokeWidth="2" />
      <rect x="14" y="12" width="132" height="20" rx="9" fill="#14171C" /><rect x="14" y="24" width="132" height="8" fill="#14171C" />
      {['M', 'T', 'W', 'T', 'F'].map((d, i) => <text key={i} x={30 + i * 24.5} y="27" textAnchor="middle" fontSize="9" fontWeight="600" fill="#fff" fontFamily="Inter, sans-serif">{d}</text>)}
      {blocks.map(([c, r, col], i) => <rect key={i} x={21 + c * 24.5} y={40 + r * 20} width="20" height="15" rx="4" fill={col} />)}
    </svg>
  )
}
function CalcArt() {
  const keys = []
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) keys.push([r, c])
  return (
    <svg viewBox="0 0 160 110" className="w-full h-[110px]" role="img" aria-label="A scientific calculator">
      <rect x="48" y="8" width="64" height="96" rx="9" fill="#14171C" />
      <rect x="55" y="15" width="50" height="18" rx="3" fill="#DEF3EA" /><rect x="86" y="21" width="14" height="5" rx="2.5" fill="#0F9E72" />
      {keys.map(([r, c], i) => <rect key={i} x={55 + c * 13} y={39 + r * 15} width="10" height="11" rx="2.5" fill={c === 3 && r === 3 ? '#E0562A' : c === 3 ? '#2451E0' : '#E6E3D9'} />)}
    </svg>
  )
}
function TableArt() {
  const cols = ['#FAE0E6', '#FBE7DE', '#E6ECFD', '#E6ECFD', '#DEF3EA', '#fff', '#FEF3C7', '#EDE9FE']
  const cells = []
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) if (!(r === 0 && c > 0 && c < 7)) cells.push([r, c])
  return (
    <svg viewBox="0 0 160 110" className="w-full h-[110px]" role="img" aria-label="Part of the periodic table">
      {cells.map(([r, c], i) => <rect key={i} x={20 + c * 15.5} y={22 + r * 17} width="13" height="14" rx="2.5" fill={cols[c]} stroke="#14171C" strokeOpacity=".35" />)}
      <text x="26.5" y="33" fontSize="8" fontWeight="700" fontFamily="Inter, sans-serif" fill="#14171C">H</text>
      <text x="136" y="33" fontSize="7.5" fontWeight="700" fontFamily="Inter, sans-serif" fill="#14171C">He</text>
    </svg>
  )
}

const TOOLS = [
  { art: <CalcArt />, title: 'Precision toolkit', body: 'A scientific calculator, unit converter and equation solver, ready the moment your coursework needs them.' },
  { art: <TableArt />, title: 'Science reference', body: 'The full periodic table and the constants you need, one tap away while you revise.' },
  { art: <CardsArt />, title: 'Smart recall', body: 'Flashcards built from your lessons. What you miss returns soon; what you know waits longer.' },
  { art: <PlannerArt />, title: 'Target planner', body: 'Set the CGPA you want and see exactly what to score in each course to reach it.' }
]

export function ToolsShowcase() {
  return (
    <section className="px-5 sm:px-7 py-16 sm:py-20" data-testid="tools-showcase">
      <div className="max-w-[1120px] mx-auto">
        <Head kicker="Study tools" title="A toolkit for serious students" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TOOLS.map((t, i) => (
            <Reveal key={t.title} delay={i * 100} className="bg-white border border-line rounded-2xl p-5">
              <div className="bg-paper-2 rounded-xl py-3 mb-4">{t.art}</div>
              <div className="font-display text-[15.5px] font-semibold mb-1.5 leading-snug">{t.title}</div>
              <p className="text-sm text-graphite/65 leading-relaxed">{t.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
