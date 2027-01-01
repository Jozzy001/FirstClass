import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCourse } from '../data/courseData.js'
import { POSTUTME_SUBJECTS, POSTUTME_FACULTIES, JAMB_SUBJECTS, subjectLook } from '../data/jambSubjects.js'
import { getTopicRuns, onStoreChange } from '../lib/store.js'
import { buildReport, nextFocus } from '../lib/postUtmeProgress.js'
import { hasDrill } from '../lib/practiceGen.js'
import { topicHasLesson } from '../lib/lessons.js'

export function useReport(track = 'postutme') {
  const [tick, setTick] = useState(0)
  useEffect(() => onStoreChange(() => setTick((t) => t + 1)), [])
  let facultyId = ''
  try { facultyId = localStorage.getItem('fc_pu_faculty') || '' } catch { /* storage unavailable */ }
  const f = track === 'jamb' ? null : POSTUTME_FACULTIES.find((x) => x.id === facultyId)
  const codes = track === 'jamb' ? JAMB_SUBJECTS.map((s) => s.code) : f ? f.subjects : POSTUTME_SUBJECTS.map((s) => s.code)
  const courses = codes.map((c) => getCourse(c)).filter(Boolean)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const report = React.useMemo(() => buildReport(getTopicRuns(), courses), [tick, codes.join()])
  return { report, courses, faculty: f }
}

export function TopicActions({ t, primary, dark }) {
  const lesson = topicHasLesson(t.code, t.topicId)
  const drill = hasDrill(t.code, t.topicId)
  const main = drill ? `/postutme/drill/${t.code}/${t.topicId}` : `/course/${t.code}/practice/${t.topicId}`
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {lesson && <Link to={`/course/${t.code}/read/${t.topicId}`} data-testid={`learn-${t.topicId}`} className="press bg-cobalt-pale text-cobalt-deep border-2 border-cobalt/20 px-4 py-2 rounded-full text-[13px] font-bold">Learn it</Link>}
      <Link to={main} data-testid={`drill-${t.topicId}`} className={`press px-4 py-2 rounded-full text-[13px] font-bold ${primary ? 'bg-cobalt text-white' : 'border-2 border-line bg-white'}`}>{drill ? 'New questions' : 'Practise'}</Link>
      {drill && <Link to={`/course/${t.code}/practice/${t.topicId}`} className={`press px-4 py-2 rounded-full text-[13px] font-bold ${dark ? 'border-2 border-white/30 text-white bg-white/[0.08]' : 'border-2 border-line bg-white'}`}>Past questions</Link>}
    </div>
  )
}

const Bar = ({ value, tone }) => (
  <div className="h-2 rounded-full bg-line overflow-hidden"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(3, value)}%` }} /></div>
)

function Trend({ t }) {
  if (t.change === null) return null
  const up = t.trend === 'up', down = t.trend === 'down'
  return <span className={`text-[12px] font-bold ${up ? 'text-mint' : down ? 'text-rose' : 'text-graphite/50'}`}>{up ? '▲' : down ? '▼' : '●'} {t.change > 0 ? '+' : ''}{t.change} since your first try</span>
}

export default function PostUtmeProgress({ track = 'postutme' }) {
  const jamb = track === 'jamb'
  const home = jamb ? '/jamb' : '/postutme'
  const { report, faculty } = useReport(track)
  const o = report.overall
  const focus = nextFocus(report)
  const maxBar = 100
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-7 py-6 sm:py-10" data-testid="pu-progress">
      <Link to={home} className="text-sm text-graphite/60 font-medium">← {jamb ? 'JAMB' : 'Post-UTME'}</Link>
      <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-tight mt-2 mb-1">Your progress</h1>
      <p className="text-[14px] text-graphite/65 mb-5">{jamb ? 'All JAMB subjects.' : faculty ? `Subjects for ${faculty.name}.` : 'All Post-UTME subjects.'} Watch your scores climb as you fix your weak areas.</p>

      {o.sessions === 0 ? (
        <div className="bg-white border-2 border-dashed border-line rounded-2xl p-6 text-center mb-6" data-testid="pu-progress-empty">
          <div className="text-[34px] mb-1" aria-hidden="true">🌱</div>
          <div className="font-display text-lg font-bold mb-1">Nothing to show yet</div>
          <p className="text-[14px] text-graphite/65 mb-4">Do your first set of questions and this page will show what you are good at, what to fix, and how you improve.</p>
          <Link to={home} className="press inline-block bg-cobalt text-white px-6 py-2.5 rounded-full font-bold text-sm">Pick a subject</Link>
        </div>
      ) : (
        <>
          <div className="hero-glow text-white rounded-3xl p-5 sm:p-7 mb-5 relative overflow-hidden" data-testid="pu-overall">
            <div className="grid grid-cols-3 gap-3 text-center relative">
              <div><div className="font-display text-[30px] sm:text-[38px] font-extrabold leading-none num">{o.answered}</div><div className="text-[12px] text-white/70 mt-1">questions answered</div></div>
              <div><div className="font-display text-[30px] sm:text-[38px] font-extrabold leading-none num">{o.accuracy}%</div><div className="text-[12px] text-white/70 mt-1">overall accuracy</div></div>
              <div><div className="font-display text-[30px] sm:text-[38px] font-extrabold leading-none num">{o.daysPractised}</div><div className="text-[12px] text-white/70 mt-1">day{o.daysPractised === 1 ? '' : 's'} practised</div></div>
            </div>
            {o.change !== null ? (
              <div className="mt-5 bg-white/[0.14] rounded-2xl px-4 py-3 text-[14.5px] relative" data-testid="pu-improvement">
                When you started you scored <strong>{o.start}%</strong>. Your latest sessions average <strong>{o.now}%</strong>
                {o.change > 0 ? <>. That is <strong className="text-zest">{o.change} points better</strong>. Keep going.</> : o.change < 0 ? <>. That is {Math.abs(o.change)} points lower, so slow down and read the working after each answer.</> : <>. Hold steady, then push on to the weak topics below.</>}
              </div>
            ) : (
              <div className="mt-5 bg-white/[0.14] rounded-2xl px-4 py-3 text-[14px] relative">Do a few more sets and we will show how much you have improved.</div>
            )}
          </div>

          {o.series.length > 1 && (
            <section className="bg-white border-2 border-line rounded-2xl p-4 sm:p-5 mb-6" data-testid="pu-chart">
              <div className="flex justify-between items-baseline mb-3"><h2 className="font-display text-[16px] font-extrabold">Score by day</h2><span className="text-[12px] text-graphite/50">last {o.series.length} days you practised</span></div>
              <div className="flex items-end gap-1.5 h-[110px]" role="img" aria-label={`Daily scores from ${o.series[0].pct}% to ${o.series[o.series.length - 1].pct}%`}>
                {o.series.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center justify-end h-full min-w-0" title={`${d.day}: ${d.pct}% of ${d.answered}`}>
                    <div className="text-[10px] font-bold text-graphite/60 mb-0.5">{d.pct}</div>
                    <div className={`w-full rounded-t-md ${d.pct >= 75 ? 'bg-mint' : d.pct >= 50 ? 'bg-cobalt' : 'bg-flame'}`} style={{ height: `${Math.max(4, (d.pct / maxBar) * 82)}%` }} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {focus && (
        <section className="bg-night text-white rounded-2xl p-5 mb-6" data-testid="pu-focus">
          <div className="text-[12px] font-bold uppercase tracking-wide text-zest mb-1">{focus.kind === 'weak' ? 'Fix this first' : focus.kind === 'new' ? 'Try something new' : 'Keep building'}</div>
          <div className="font-display text-[20px] font-extrabold leading-tight">{focus.topic.title}</div>
          <div className="text-[13px] text-white/70 mt-0.5">{focus.topic.subject}{focus.topic.recent !== null ? ` · recent score ${focus.topic.recent}%` : ' · not tried yet'}</div>
          <TopicActions t={focus.topic} primary dark />
        </section>
      )}

      {report.weak.length > 0 && (
        <section className="mb-7" data-testid="pu-weak">
          <h2 className="font-display text-xl font-extrabold mb-1">Weak areas</h2>
          <p className="text-[13.5px] text-graphite/65 mb-3">Topics where your recent score is under 50%. Learn the topic, then drill it with new questions until it moves.</p>
          <div className="space-y-3">
            {report.weak.map((t) => {
              const look = subjectLook(t.code)
              return (
                <div key={`${t.code}${t.topicId}`} className="bg-white border-2 border-line rounded-2xl p-4" data-testid={`weak-${t.topicId}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><div className="font-display text-[16px] font-bold leading-tight">{t.title}</div><div className="text-[12px] text-graphite/55 mt-0.5">{look.icon} {t.subject} · {t.attempts} attempt{t.attempts === 1 ? '' : 's'}</div></div>
                    <div className="font-display text-[22px] font-extrabold text-flame num">{t.recent}%</div>
                  </div>
                  <div className="mt-2"><Bar value={t.recent} tone="bg-flame" /></div>
                  <div className="mt-1.5"><Trend t={t} /></div>
                  <TopicActions t={t} />
                </div>
              )
            })}
          </div>
        </section>
      )}

      {report.strong.length > 0 && (
        <section className="mb-7" data-testid="pu-strong">
          <h2 className="font-display text-xl font-extrabold mb-2">Your strong topics</h2>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {report.strong.map((t) => (
              <div key={`${t.code}${t.topicId}`} className="bg-white border border-line rounded-xl px-4 py-3">
                <div className="flex justify-between gap-2"><span className="font-semibold text-[14px] leading-tight">{t.title}</span><span className="font-extrabold text-mint">{t.recent}%</span></div>
                <div className="text-[12px] text-graphite/50 mt-0.5">{t.subject}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {report.topics.some((t) => t.status === 'early' || t.status === 'building') && (
        <section className="mb-7" data-testid="pu-building">
          <h2 className="font-display text-xl font-extrabold mb-2">Getting there</h2>
          <div className="space-y-2">
            {report.topics.filter((t) => t.status === 'early' || t.status === 'building').map((t) => (
              <div key={`${t.code}${t.topicId}`} className="bg-white border border-line rounded-xl px-4 py-3">
                <div className="flex justify-between gap-2 items-baseline"><span className="font-semibold text-[14px] leading-tight">{t.title}</span><span className="font-extrabold text-cobalt-deep">{t.recent}%</span></div>
                <div className="mt-1.5"><Bar value={t.recent} tone="bg-cobalt" /></div>
                <div className="flex justify-between items-center mt-1.5"><span className="text-[12px] text-graphite/50">{t.subject}{t.status === 'early' ? ' · only a few questions so far' : ''}</span><Trend t={t} /></div>
              </div>
            ))}
          </div>
        </section>
      )}

      {report.untried.length > 0 && o.sessions > 0 && (
        <section className="mb-4" data-testid="pu-untried">
          <h2 className="font-display text-xl font-extrabold mb-1">Not tried yet</h2>
          <p className="text-[13.5px] text-graphite/65 mb-3">{report.untried.length} topic{report.untried.length === 1 ? '' : 's'} you have not touched. Weak spots hide here.</p>
          <div className="flex flex-wrap gap-2">
            {report.untried.slice(0, 18).map((t) => (
              <Link key={`${t.code}${t.topicId}`} to={hasDrill(t.code, t.topicId) ? `/postutme/drill/${t.code}/${t.topicId}` : `/course/${t.code}/practice/${t.topicId}`} className="press bg-white border border-line rounded-full px-3.5 py-1.5 text-[13px] font-semibold">{t.title}</Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
