import { BRAND } from '../config/brand.js'
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, emailLink, whatsappLink } from '../lib/support.js'
import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import { LevelJourney, LessonGallery, FacultiesBand, ToolsShowcase, StudentPictures } from '../components/LandingPictures.jsx'
import { getAllCourses, isJambCourse } from '../data/courseData.js'
import { JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { topicHasLesson } from '../lib/lessons.js'
import { reducedMotion, useCountUp } from '../lib/useMotion.js'

// Public landing page: it explains the app and sends visitors to sign up or log in.
// Courses, tests and results are only opened once a student is signed in.

const STEPS = [
  { n: '01', title: 'Create your account', body: 'Sign up with your phone number, pick your level, faculty and courses, then choose how fast you want to study.' },
  { n: '02', title: 'Learn, then pass the topic test', body: 'Guided lessons, then a test on the topic. Pass it with 50% and move on.' },
  { n: '03', title: 'Write the exam and move up', body: 'Finish a course and its exam opens, scored out of 100 with a grade and your CGPA. Retake it if you need to. Pass every course to be promoted.' }
]

const FEATURES = [
  { icon: '🎯', title: 'Real JAMB and Post-UTME past questions', body: 'Practise by subject and topic with the right answer and an explanation straight after every question, so every mistake teaches you something.' },
  { icon: '⏱️', title: 'Timed mock exams scored out of 400', body: 'Sit the full UTME: Use of English plus three subjects, 180 questions in 2 hours. Or drill one subject. Answers and corrections come after you submit.' },
  { icon: '📖', title: 'Lessons that start from scratch', body: 'Every topic is broken into short parts with plain-language explanations, worked examples, diagrams and exercises before you move on.' },
  { icon: '🔍', title: 'Weak topics found for you', body: 'The topics you keep getting wrong are surfaced on your dashboard, so you spend your time where it counts.' },
  { icon: '🎓', title: 'University courses too', body: 'Once you are in, keep going: course lessons, timed course exams, grades and a credit-unit weighted CGPA on the 5.0 scale.' },
  { icon: '🔥', title: 'Habits that stick', body: 'A daily question goal, a study streak and a focus timer help you build a steady revision routine.' }
]

// A few well-known courses shown first; the rest appear under "View all courses".
const FEATURED = ['PHY101', 'CHM101', 'MTH101', 'BIO101', 'COS101', 'STA112', 'GST102', 'GET101']

const FAQ = [
  { q: 'Is Alma Online for JAMB and Post-UTME?', a: 'Yes. You get lessons, past questions and timed mock exams in all 11 subjects, including Use of English, which every candidate writes. When you get into university, the same account carries on with your course lessons and exams.' },
  { q: 'Is the mock exam like the real UTME?', a: 'It follows the same shape: Use of English plus three subjects, 180 questions in 2 hours, scored out of 400. Every paper is a fresh mix of past questions, and answers and corrections are shown after you submit.' },
  { q: 'Is it free?', a: 'Yes. Everything is free. If we add paid features later, you will be told clearly before anything changes.' },
  { q: 'Do I need an email address?', a: 'No. You sign up and log in with your phone number and a password. Email is optional.' },
  { q: 'Which devices does it work on?', a: 'Phones, tablets and computers. Open Alma Online in your browser, or add it to your home screen or desktop to use it like an app.' },
  { q: 'I forgot my password. What do I do?', a: `Message us on WhatsApp (${SUPPORT_PHONE_DISPLAY}) or email ${SUPPORT_EMAIL} with the phone number you signed up with, and we will help you get back in.` },
  { q: 'Where do the questions come from?', a: 'JAMB and Post-UTME practice uses real past questions. University courses use past exam questions and questions written from the lecture notes. Where a question was unclear or incomplete, we hold it back rather than guess.' }
]

export default function Home() {
  const allCourses = getAllCourses()
  const courses = allCourses.filter((c) => !isJambCourse(c.code))
  const jambCourses = allCourses.filter((c) => isJambCourse(c.code))
  const jambQuestions = jambCourses.reduce((s, c) => s + c.topics.reduce((a, t) => a + t.questionCount, 0), 0)
  const jambLessons = jambCourses.reduce((s, c) => s + c.topics.filter((t) => topicHasLesson(c.code, t.id)).length, 0)
  const [showAll, setShowAll] = useState(false)
  const shownCourses = showAll ? courses : FEATURED.map((code) => courses.find((c) => c.code === code)).filter(Boolean)
  const topicCount = courses.reduce((s, c) => s + c.topics.length, 0)
  const questionCount = courses.reduce((s, c) => s + c.topics.reduce((a, t) => a + t.questionCount, 0), 0)

  return (
    <div>
      {/* Hero */}
      <section className="night-glow text-white px-5 sm:px-7 pt-12 pb-16 sm:pt-20 sm:pb-24 relative overflow-hidden">
                <div className="max-w-[1120px] mx-auto grid md:grid-cols-[1.1fr_0.9fr] gap-12 md:gap-14 items-center relative">
          <div>
            <span className="chip bg-zest text-night mb-5">Alma Online · JAMB to final year</span>
            <h1 className="font-display text-[40px] md:text-[60px] font-extrabold leading-[1.02] mb-5">
              Learn easier. Study smarter. <span className="text-zest">Pass with confidence.</span>
            </h1>
            <p className="text-[16.5px] text-white/75 max-w-[500px] mb-8 leading-relaxed">
              Guided lessons, real past questions and timed mock exams, from JAMB and Post-UTME all the way to your final level. All on your phone.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link to="/signup" className="press !bg-none !bg-zest !text-night px-7 py-4 rounded-full font-extrabold text-[15px] !shadow-none ring-4 ring-zest/25">
                Start free
              </Link>
              <Link to="/login" className="press border-2 border-white/30 text-white px-7 py-4 rounded-full font-bold text-[15px]">
                I already have an account
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 mt-6 text-[12.5px] font-semibold">
              <span className="chip bg-white/10 text-white">✓ Free to start</span>
              <span className="chip bg-white/10 text-white">✓ No card needed</span>
              <span className="chip bg-white/10 text-white">✓ Sign up with your phone number</span>
            </div>
          </div>

          <DashboardPreview />
        </div>
      </section>

      {/* Real numbers */}
      <section className="bg-gradient-to-r from-cobalt-deep via-cobalt to-[#8B5CFF] text-white px-5 sm:px-7 py-9" data-testid="stats-strip">
        <div className="max-w-[1120px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <Stat value={jambCourses.filter((c) => c.code.startsWith('J')).length} label="JAMB subjects" />
          <Stat value={jambQuestions} label="JAMB and Post-UTME questions" format />
          <Stat value={jambLessons} label="JAMB topic lessons" />
          <Stat value="400" label="mock exam score scale" />
        </div>
      </section>

      {/* Two paths */}
      <section className="px-5 sm:px-7 pt-14 sm:pt-20" data-testid="paths">
        <div className="max-w-[1120px] mx-auto">
          <SectionHead kicker="Choose your path" title="One app, from the exam hall to graduation" />
          <div className="grid md:grid-cols-2 gap-4">
            <Reveal className="hero-glow text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-pop">
              <div className="absolute -right-4 -top-4 text-[110px] leading-none opacity-20 select-none" aria-hidden="true">🎯</div>
              <span className="chip bg-zest text-night mb-4">JAMB and Post-UTME</span>
              <h3 className="font-display text-[26px] sm:text-[30px] font-extrabold leading-tight mb-2 relative">Get the score that gets you in</h3>
              <p className="text-white/80 text-[14.5px] leading-relaxed mb-5 max-w-[420px] relative">Lessons, real past questions and timed mock exams in all 11 subjects, so you walk into the exam hall ready.</p>
              <Link to="/signup" className="press inline-block !bg-none !bg-white !text-night px-6 py-3 rounded-full font-extrabold text-sm !shadow-none relative">Start JAMB prep</Link>
            </Reveal>
            <Reveal delay={120} className="bg-white border-2 border-line rounded-3xl p-6 sm:p-8 relative overflow-hidden lift">
              <div className="absolute -right-4 -top-4 text-[110px] leading-none opacity-10 select-none" aria-hidden="true">🎓</div>
              <span className="chip bg-cobalt-pale text-cobalt-deep mb-4">University</span>
              <h3 className="font-display text-[26px] sm:text-[30px] font-extrabold leading-tight mb-2 relative">Pass your courses and move up</h3>
              <p className="text-graphite/65 text-[14.5px] leading-relaxed mb-5 max-w-[420px] relative">Pick your faculty and courses, learn topic by topic, write timed course exams and track your CGPA from 100 level.</p>
              <Link to="/signup" className="press inline-block bg-cobalt text-white px-6 py-3 rounded-full text-sm relative">Start university prep</Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* JAMB spotlight */}
      <section className="px-5 sm:px-7 py-14 sm:py-20" data-testid="jamb-spotlight">
        <div className="max-w-[1120px] mx-auto">
          <SectionHead kicker="JAMB and Post-UTME" title="Ten subjects. Real questions. A mock that feels like the real thing." />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            {JAMB_SUBJECTS.map((j, i) => {
              const look = subjectLook(j.code)
              return (
                <Reveal key={j.code} from="scale" delay={Math.min(i, 9) * 50} className="bg-white border-2 border-line rounded-2xl p-3.5 text-center">
                  <div className="w-11 h-11 mx-auto rounded-xl flex items-center justify-center text-[22px] mb-2 shadow-card" style={{ backgroundImage: `linear-gradient(135deg, ${look.from}, ${look.to})` }} aria-hidden="true">{look.icon}</div>
                  <div className="font-display text-[13.5px] font-bold leading-tight">{j.name}</div>
                </Reveal>
              )
            })}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: '🎯', t: 'Practise by topic', b: 'Real past questions with the answer and an explanation straight after each one.' },
              { icon: '📖', t: 'Learn what you miss', b: 'Short lessons with examples, diagrams and exercises for every topic you find hard.' },
              { icon: '⏱️', t: 'Mock like the UTME', b: 'Use of English plus three subjects, 180 questions, 2 hours, scored out of 400.' }
            ].map((x, i) => (
              <Reveal key={x.t} delay={i * 100} className="bg-night text-white rounded-2xl p-5 night-glow">
                <div className="w-11 h-11 rounded-xl bg-zest text-night flex items-center justify-center text-[22px] mb-3" aria-hidden="true">{x.icon}</div>
                <div className="font-display text-[18px] font-bold mb-1">{x.t}</div>
                <p className="text-sm text-white/70 leading-relaxed">{x.b}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <LevelJourney />

      {/* How it works */}
      <section className="px-5 sm:px-7 py-16 sm:py-20">
        <div className="max-w-[1120px] mx-auto">
          <SectionHead kicker="How it works" title="From sign-up to the next level in three steps" />
          <div className="grid md:grid-cols-3 gap-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 120} className="bg-white border-2 border-line rounded-2xl p-6 lift">
                <div className="w-11 h-11 rounded-full bg-zest text-night font-display font-extrabold text-lg flex items-center justify-center mb-4">{i + 1}</div>
                <div className="font-display text-[17px] font-semibold mb-2 leading-snug">{s.title}</div>
                <p className="text-sm text-graphite/65 leading-relaxed">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <StudentPictures />
      <LessonGallery />
      <FacultiesBand />

      {/* Features */}
      <section className="bg-paper-2 px-5 sm:px-7 py-16 sm:py-20 border-y border-line">
        <div className="max-w-[1120px] mx-auto">
          <SectionHead kicker="What you get" title="Everything you need to revise properly" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 110} className="bg-white border border-line rounded-xl p-6">
                <div className="text-2xl mb-3" aria-hidden="true">{f.icon}</div>
                <div className="font-display text-[15.5px] font-semibold mb-1.5">{f.title}</div>
                <p className="text-sm text-graphite/65 leading-relaxed">{f.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ToolsShowcase />

      {/* Pricing: free only for now */}
      <section className="px-5 sm:px-7 py-16 sm:py-20 overflow-x-clip" data-testid="pricing">
        <div className="max-w-[860px] mx-auto">
          <SectionHead kicker="Pricing" title="Free." />
          <Reveal from="scale" className="bg-white border border-line rounded-2xl p-6 max-w-[420px] mx-auto">
            <div className="font-display text-lg font-semibold mb-1">Free</div>
            <div className="font-display text-3xl font-bold mb-3" data-testid="home-price">₦0</div>
            <ul className="text-sm text-graphite/75 space-y-2">
              <li>✓ Every JAMB and Post-UTME subject, lesson and past question</li>
              <li>✓ Timed mock exams scored out of 400</li>
              <li>✓ University course tests and your CGPA slip</li>
              <li>✓ Daily challenge, XP and badges</li>
              <li>✓ Dashboard, streak and weak-topic tracking</li>
            </ul>
            <Link to="/signup" className="press block text-center bg-flame text-white py-3 rounded font-medium text-sm mt-5">Start free</Link>
          </Reveal>
        </div>
      </section>

      {/* Courses available */}
      <section className="px-5 sm:px-7 py-16 sm:py-20" data-testid="course-showcase">
        <div className="max-w-[1120px] mx-auto">
        <SectionHead kicker="University course library" title="University courses you can study today" />
        <div className="flex flex-wrap gap-2.5 mb-6">
          {shownCourses.map((c, i) => (
            <Reveal key={c.code} from="scale" delay={Math.min(i, 8) * 60} className="bg-white border border-line rounded-lg px-4 py-2.5">
              <span className="font-mono text-xs text-cobalt-deep font-medium mr-2">{c.code}</span>
              <span className="text-sm">{c.title}</span>
            </Reveal>
          ))}
        </div>
        {courses.length > FEATURED.length && (
          <button onClick={() => setShowAll((v) => !v)} className="press text-sm font-medium text-cobalt py-2 mb-2" aria-expanded={showAll} data-testid="courses-toggle">
            {showAll ? 'Show fewer courses' : `View all ${courses.length} university courses`}
          </button>
        )}
        <p className="text-sm text-graphite/60">
          More courses are added regularly. <Link to="/signup" className="text-cobalt font-medium inline-block py-2">Create a free account</Link> to open them.
        </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-paper-2 px-5 sm:px-7 py-16 sm:py-20 border-y border-line">
        <div className="max-w-[760px] mx-auto">
          <SectionHead kicker="Questions" title="Quick answers" />
          <div className="space-y-3">
            {FAQ.map((f, i) => (
              <Reveal as="details" key={f.q} delay={i * 70} className="bg-white border border-line rounded-lg px-5 py-4 group">
                <summary className="font-medium text-[15px] cursor-pointer list-none flex justify-between items-center gap-4">
                  {f.q}
                  <span className="text-graphite/40 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                </summary>
                <p className="text-sm text-graphite/65 mt-3 leading-relaxed">{f.a}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="night-glow text-white text-center py-16 sm:py-20 px-5 sm:px-7">
        <Reveal>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold mb-3.5">Ready to start your first topic?</h2>
        <p className="text-white/60 text-[15.5px] mb-7 max-w-[480px] mx-auto">
          Create your free account, choose JAMB and Post-UTME or university, and you can start learning in a minute.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link to="/signup" className="press !bg-none !bg-zest !text-night px-7 py-3.5 rounded-full font-extrabold text-sm !shadow-none">Create your account</Link>
          <Link to="/login" className="press border-2 border-white/30 px-7 py-3.5 rounded-full font-bold text-sm">Log in</Link>
        </div>
        </Reveal>
      </section>

      <footer className="bg-night border-t border-white/10 py-6 text-center text-xs text-white/50">
        <div>
          Need help?{' '}
          <a href={whatsappLink('Hello Alma Online support, ')} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 inline-block py-1.5">
            WhatsApp {SUPPORT_PHONE_DISPLAY}
          </a>
          {' · '}
          <a href={emailLink('Alma Online: help', '')} className="underline underline-offset-2 inline-block py-1.5">
            {SUPPORT_EMAIL}
          </a>
        </div>
        <div className="mt-1">© Alma Online · Built for Nigerian students, from JAMB to final year</div>
        <div className="mt-1 text-white/55" data-testid="powered-by">{BRAND.POWERED_BY}</div>
      </footer>
    </div>
  )
}

function SectionHead({ kicker, title }) {
  return (
    <Reveal className="max-w-[600px] mb-9">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">{kicker}</div>
      <h2 className="font-display text-2xl sm:text-[28px] font-semibold -tracking-wide leading-tight">{title}</h2>
    </Reveal>
  )
}

// Counts up the first time it scrolls into view.
function Stat({ value, label, format }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(typeof value !== 'number')
  useEffect(() => {
    if (seen) return undefined
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return undefined
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSeen(true)
        io.disconnect()
      }
    }, { threshold: 0.4 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])
  const n = useCountUp(typeof value === 'number' && seen ? value : 0, { duration: 1400 })
  const shown = typeof value !== 'number' ? value : format ? Number(n).toLocaleString('en-US') : n
  return (
    <div ref={ref}>
      <div className="font-display text-3xl font-bold num">{shown}</div>
      <div className="text-xs text-white/60 mt-1">{label}</div>
    </div>
  )
}

// A static illustration of the student dashboard. The numbers are an example, not real data.
function DashboardPreview() {
  const cgpa = useCountUp(4.52, { decimals: 2, duration: 1400, delay: 500 })
  const streak = useCountUp(6, { duration: 900, delay: 700 })
  const tiltRef = useRef(null)
  // On a mouse, the preview card tilts gently toward the pointer.
  const canTilt = () => !reducedMotion() && window.matchMedia?.('(pointer: fine)').matches
  function onMove(e) {
    if (!canTilt()) return
    const r = tiltRef.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    tiltRef.current.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`
  }
  function onLeave() {
    if (tiltRef.current) tiltRef.current.style.transform = ''
  }
  return (
    <div className="relative" aria-hidden="true">
      <div
        ref={tiltRef}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={{ transition: 'transform 0.2s ease-out' }}
        className="bg-white border border-line rounded-3xl p-4 sm:p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] text-graphite -rotate-1"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-sm font-semibold">Good morning, Ada</div>
          <div className="font-mono text-[11px] text-graphite/40 uppercase">Example</div>
        </div>
        <div className="grid grid-cols-[1.2fr_1fr] gap-3 mb-3">
          <div className="bg-night text-white rounded-xl p-4">
            <div className="font-mono text-[11px] text-white/60 uppercase mb-1">Your CGPA</div>
            <div className="font-display text-3xl font-bold leading-none">{cgpa}<span className="text-xs text-white/40"> / 5</span></div>
            <div className="text-[11px] text-white/60 mt-2">First Class</div>
          </div>
          <div className="bg-paper-2 rounded-xl p-4">
            <div className="font-mono text-[11px] text-graphite/50 uppercase mb-1">Streak</div>
            <div className="font-display text-3xl font-bold leading-none">{streak}<span className="text-xs text-graphite/40"> days</span></div>
            <div className="flex gap-1 mt-2.5">
              {[1, 1, 1, 1, 1, 1, 0].map((on, i) => (
                <i key={i} style={{ '--i': i }} className={`flex-1 h-2 rounded-sm ${on ? 'bg-mint pop' : 'bg-white'}`} />
              ))}
            </div>
          </div>
        </div>
        {[['BIO101', 70, '68/100 · B'], ['CHM101', 40, '74/100 · A'], ['MTH101', 15, 'Not tested']].map(([code, pct, tag], bi) => (
          <div key={code} className="border border-line rounded-lg px-3 py-2.5 mb-2 last:mb-0">
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="font-mono text-cobalt-deep font-medium">{code}</span>
              <span className="text-graphite/50">{tag}</span>
            </div>
            <div className="h-1.5 bg-paper-2 rounded-sm"><div className="h-full bg-cobalt rounded-sm bar-grow" style={{ width: `${pct}%`, '--i': bi + 2 }} /></div>
          </div>
        ))}
      </div>
      <div className="float absolute -top-4 right-3 bg-sun text-night rounded-full px-3.5 py-2 text-xs font-extrabold shadow-[0_10px_24px_-10px_rgba(20,23,28,0.3)]" style={{ '--d': '0s' }}>
        <span className="mr-1">🔥</span>6-day streak
      </div>
      <div className="float absolute -bottom-4 left-3 bg-mint text-white rounded-full px-3.5 py-2 text-xs font-medium shadow-[0_10px_24px_-10px_rgba(15,158,114,0.6)]" style={{ '--d': '1.1s' }}>
        A in CHM101
      </div>
      <div className="float hidden md:block absolute -bottom-5 right-8 bg-cobalt text-white rounded-full px-3.5 py-2 text-xs font-medium shadow-[0_10px_24px_-10px_rgba(36,81,224,0.6)]" style={{ '--d': '2s' }}>
        Goal reached ✓
      </div>
    </div>
  )
}
