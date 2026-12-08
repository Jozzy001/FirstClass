import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, emailLink, whatsappLink } from '../lib/support.js'
import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PAYWALL_ON } from '../data/plans.js'
import Reveal from '../components/Reveal.jsx'
import PriceTag from '../components/PriceTag.jsx'
import { BANK } from '../data/bank.js'
import { getAllCourses } from '../data/courseData.js'
import { reducedMotion, useCountUp } from '../lib/useMotion.js'

// Public landing page: it explains the app and sends visitors to sign up or log in.
// Courses, tests and results are only opened once a student is signed in.

const STEPS = [
  { n: '01', title: 'Create your account', body: 'Sign up with your phone number, pick your faculty and add the courses you are offering this session.' },
  { n: '02', title: 'Read, then practise', body: 'Short topic notes end with the key formula or fact. Then answer past-question style practice, with the reason behind every answer.' },
  { n: '03', title: 'Test yourself, see your CGPA', body: 'Take a timed test for each course. Get a score out of 100, a grade, and a result slip with your CGPA on the 5.0 scale.' }
]

const FEATURES = [
  { icon: '📖', title: 'Lessons that start from scratch', body: 'Every course is broken into short topics. Lessons explain each idea in plain language, show worked examples, and give you exercises before you move on.' },
  { icon: '🎯', title: 'Practice by topic', body: 'Answer questions one topic at a time and see the explanation straight away, so you learn from every mistake.' },
  { icon: '⏱️', title: 'Timed course tests', body: '30 questions in 45 minutes, scored out of 100. If your device locks or the page reloads, you pick up where you stopped.' },
  { icon: '🎓', title: 'Result slip and CGPA', body: 'Letter grade, grade points and a credit-unit weighted CGPA on the 5.0 scale, just like your school result.' },
  { icon: '🔍', title: 'Weak topics found for you', body: 'The topics you keep getting wrong are surfaced on your dashboard, so you spend time where it counts.' },
  { icon: '🔥', title: 'Habits that stick', body: 'A daily question goal, a study streak and a focus timer help you build a steady revision routine.' }
]

// A few well-known courses shown first; the rest appear under "View all courses".
const FEATURED = ['PHY101', 'CHM101', 'MTH101', 'BIO101', 'COS101', 'STA112', 'GST102', 'GET101']

const FAQ = [
  { q: 'Is it free?', a: PAYWALL_ON
      ? `You can try it free: the first topic of every course, the daily challenge, XP and badges cost nothing. Full access, which opens every topic and the timed course tests, is ₦${BANK.PRICE_NGN.toLocaleString('en-NG')} for 5 months. You pay once by bank transfer, nothing renews by itself, and your account usually unlocks within a few minutes.`
      : 'Yes. Everything is free while FirstClass is new. If we add paid features later, you will be told clearly before anything changes.' },
  { q: 'Do I need an email address?', a: 'No. You sign up and log in with your phone number and a password. Email is optional.' },
  { q: 'Which devices does it work on?', a: 'Phones, tablets and computers. Open FirstClass in your browser, or add it to your home screen or desktop to use it like an app.' },
  { q: 'I forgot my password. What do I do?', a: `Message us on WhatsApp (${SUPPORT_PHONE_DISPLAY}) or email ${SUPPORT_EMAIL} with the phone number you signed up with, and we will help you get back in.` },
  { q: 'Where do the questions come from?', a: 'They are built from past exam questions. Where a question was unclear or incomplete, we hold it back rather than guess.' }
]

export default function Home() {
  const courses = getAllCourses()
  const [showAll, setShowAll] = useState(false)
  const shownCourses = showAll ? courses : FEATURED.map((code) => courses.find((c) => c.code === code)).filter(Boolean)
  const topicCount = courses.reduce((s, c) => s + c.topics.length, 0)
  const questionCount = courses.reduce((s, c) => s + c.topics.reduce((a, t) => a + t.questionCount, 0), 0)

  return (
    <div>
      {/* Hero */}
      <section
        className="px-5 sm:px-7 pt-14 pb-16 sm:pt-20 sm:pb-24"
        style={{
          backgroundImage:
            'linear-gradient(#E6E3D9 1px, transparent 1px), linear-gradient(90deg, #E6E3D9 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          borderBottom: '1px solid #E6E3D9'
        }}
      >
        <div className="max-w-[1120px] mx-auto grid md:grid-cols-[1.1fr_0.9fr] gap-12 md:gap-14 items-center">
          <div>
            <div className="font-mono text-xs tracking-wider text-cobalt uppercase mb-4 font-medium">
              The study app for university students
            </div>
            <h1 className="font-display text-[32px] md:text-[44px] font-semibold leading-[1.12] mb-5 -tracking-wide">
              Study smarter. Score higher. Aim for your <span className="text-flame">first class</span>.
            </h1>
            <p className="text-[16.5px] text-graphite/65 max-w-[480px] mb-8 leading-relaxed">
              Step-by-step lessons, past-question practice, timed tests and a CGPA tracker, all in one place
              and ready to use on any device.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link to="/signup" className="press bg-cobalt text-white px-6 py-3.5 rounded font-medium text-sm">
                Start free
              </Link>
              <Link to="/login" className="press border border-line bg-white px-6 py-3.5 rounded font-medium text-sm">
                I already have an account
              </Link>
            </div>
            <div className="text-[12.5px] text-graphite/50 mt-4">
              {PAYWALL_ON ? 'Try it free · No card needed · Sign up with your phone number' : 'No card needed · Sign up with your phone number'}
            </div>
          </div>

          <DashboardPreview />
        </div>
      </section>

      {/* Real numbers */}
      <section className="bg-graphite text-white px-5 sm:px-7 py-8" data-testid="stats-strip">
        <div className="max-w-[1120px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <Stat value={courses.length} label="courses ready" />
          <Stat value={topicCount} label="topics with notes" />
          <Stat value={questionCount} label="practice questions" format />
          <Stat value="45 min" label="timed course tests" />
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 sm:px-7 py-16 sm:py-20">
        <div className="max-w-[1120px] mx-auto">
          <SectionHead kicker="How it works" title="From sign-up to your CGPA in three steps" />
          <div className="grid md:grid-cols-3 gap-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 120} className="bg-white border border-line rounded-xl p-6">
                <div className="font-mono text-xs text-flame font-medium mb-3">{s.n}</div>
                <div className="font-display text-[17px] font-semibold mb-2 leading-snug">{s.title}</div>
                <p className="text-sm text-graphite/65 leading-relaxed">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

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

      {/* Pricing */}
      {PAYWALL_ON && (
        <section className="px-5 sm:px-7 py-16 sm:py-20 overflow-x-clip" data-testid="pricing">
          <div className="max-w-[860px] mx-auto">
            <SectionHead kicker="Pricing" title="Try it free. Get full access when you are ready." />
            <div className="grid gap-4 sm:grid-cols-2">
              <Reveal from="left" className="bg-white border border-line rounded-2xl p-6">
                <div className="font-display text-lg font-semibold mb-1">Free</div>
                <div className="font-display text-3xl font-bold mb-3">₦0</div>
                <ul className="text-sm text-graphite/75 space-y-2">
                  <li>✓ First topic of every course</li>
                  <li>✓ Daily challenge, XP and badges</li>
                  <li>✓ Dashboard and streak</li>
                </ul>
                <Link to="/signup" className="press block text-center border border-line bg-white py-3 rounded font-medium text-sm mt-5">Start free</Link>
              </Reveal>
              <Reveal from="right" delay={140} className="bg-graphite text-white rounded-2xl p-6">
                <div className="font-display text-lg font-semibold mb-1">Full access</div>
                <div className="mb-3 [&_*]:text-white [&_.line-through]:text-white/50 [&_.bg-flame-pale]:bg-flame">
                  <PriceTag testid="home-price" />
                </div>
                <ul className="text-sm text-white/80 space-y-2">
                  <li>✓ Every topic, every lesson, every practice set</li>
                  <li>✓ Timed course tests and your CGPA slip</li>
                  <li>✓ Weak-topic tracking across all topics</li>
                </ul>
                <Link to="/signup" className="press block text-center bg-flame text-white py-3 rounded font-medium text-sm mt-5">Create your account</Link>
                <p className="text-xs text-white/50 mt-3">One payment by bank transfer. No subscription. Your account usually unlocks within a few minutes.</p>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* Courses available */}
      <section className="px-5 sm:px-7 py-16 sm:py-20" data-testid="course-showcase">
        <div className="max-w-[1120px] mx-auto">
        <SectionHead kicker="Course library" title="Courses you can study today" />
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
            {showAll ? 'Show fewer courses' : `View all ${courses.length} courses`}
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
      <section className="bg-graphite text-white text-center py-16 sm:py-20 px-5 sm:px-7">
        <Reveal>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-3.5">Ready to start your first topic?</h2>
        <p className="text-white/60 text-[15.5px] mb-7 max-w-[480px] mx-auto">
          {PAYWALL_ON ? 'Try it free. Create your account, pick your courses, and unlock everything whenever you are ready.' : 'Create your free account, pick your courses, and your dashboard will be ready in a minute.'}
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link to="/signup" className="press bg-flame text-white px-6 py-3.5 rounded font-medium text-sm">Create your account</Link>
          <Link to="/login" className="press border border-white/25 px-6 py-3.5 rounded font-medium text-sm">Log in</Link>
        </div>
        </Reveal>
      </section>

      <footer className="bg-graphite border-t border-white/10 py-6 text-center text-xs text-white/50">
        <div>
          Need help?{' '}
          <a href={whatsappLink('Hello FirstClass support, ')} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 inline-block py-1.5">
            WhatsApp {SUPPORT_PHONE_DISPLAY}
          </a>
          {' · '}
          <a href={emailLink('FirstClass: help', '')} className="underline underline-offset-2 inline-block py-1.5">
            {SUPPORT_EMAIL}
          </a>
        </div>
        <div className="mt-1">© FirstClass · Built for university students</div>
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
        className="bg-white border border-line rounded-2xl p-4 sm:p-5 shadow-[0_20px_50px_-20px_rgba(20,23,28,0.25)]"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-sm font-semibold">Good morning, Ada</div>
          <div className="font-mono text-[11px] text-graphite/40 uppercase">Example</div>
        </div>
        <div className="grid grid-cols-[1.2fr_1fr] gap-3 mb-3">
          <div className="bg-graphite text-white rounded-xl p-4">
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
      <div className="float absolute -top-4 right-3 bg-white border border-line rounded-full px-3.5 py-2 text-xs font-medium shadow-[0_10px_24px_-10px_rgba(20,23,28,0.3)]" style={{ '--d': '0s' }}>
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
