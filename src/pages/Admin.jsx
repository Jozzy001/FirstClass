import React, { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  adminDeleteAccount,
  adminResetPassword,
  adminSetDisabled,
  adminSetPlan,
  adminMakePromoter,
  adminRecordPayout,
  adminRemovePromoter,
  adminSetAppConfig,
  balanceOf,
  loadPromoterData,
  friendlyAdminError,
  generateTempPassword,
  isPaidProfile,
  loadAdminLog,
  loadStudents,
  whatsappNumber
} from '../lib/admin.js'
import { normalizePhone } from '../lib/phone.js'
import { daysUntil, formatExamDate } from '../lib/appConfig.js'

const DAY = 864e5
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const lastActive = (s) => s.progressUpdatedAt || s.createdAt || null
const testsOf = (s) => (s.progress && Array.isArray(s.progress.tests) ? s.progress.tests : [])

function ago(iso) {
  if (!iso) return 'never'
  const d = Math.floor((Date.now() - Date.parse(iso)) / DAY)
  if (d <= 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d < 30) return `${d} days ago`
  return fmtDate(iso)
}

export default function Admin() {
  const { user, isAdmin, unread } = useAuth()
  const [students, setStudents] = useState(null)
  const [promo, setPromo] = useState({ promoters: [], referrals: [], payouts: [] })
  const [log, setLog] = useState([])
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    if (!isAdmin) return
    loadStudents()
      .then(setStudents)
      .catch(() => setError('Could not load the student list. Check the rules were published (see the setup guide).'))
    loadAdminLog().then(setLog).catch(() => {})
    reloadPromo()
  }, [isAdmin])

  function reloadPromo() {
    return loadPromoterData().then(setPromo).catch(() => {})
  }

  const stats = useMemo(() => {
    if (!students) return null
    const now = Date.now()
    const within = (iso, days) => iso && now - Date.parse(iso) < days * DAY
    const courseCount = {}
    let tests = 0
    for (const s of students) {
      tests += testsOf(s).length
      for (const c of s.courses || []) courseCount[c] = (courseCount[c] || 0) + 1
    }
    const top = Object.entries(courseCount).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const deptCount = {}
    for (const s of students) {
      const d = (s.department || '').trim()
      if (d) deptCount[d.toLowerCase()] = { name: deptCount[d.toLowerCase()]?.name || d, n: (deptCount[d.toLowerCase()]?.n || 0) + 1 }
    }
    const depts = Object.values(deptCount).sort((a, b) => b.n - a.n).slice(0, 8)

    // Students per faculty, and inside each faculty, per department (typed names are merged ignoring capitals and extra spaces).
    const byFaculty = {}
    for (const s of students) {
      const fname = (s.faculty || '').trim() || 'Not chosen yet'
      const f = (byFaculty[fname] ||= { name: fname, n: 0, paid: 0, depts: {}, noDept: 0 })
      f.n += 1
      if (isPaidProfile(s)) f.paid += 1
      const raw = (s.department || '').replace(/\s+/g, ' ').trim()
      if (!raw) f.noDept += 1
      else {
        const key = raw.toLowerCase()
        const d = (f.depts[key] ||= { name: raw, n: 0 })
        d.n += 1
      }
    }
    const faculties = Object.values(byFaculty)
      .map((f) => ({ ...f, depts: Object.values(f.depts).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)) }))
      .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    return {
      faculties,
      total: students.length,
      new7: students.filter((s) => within(s.createdAt, 7)).length,
      active7: students.filter((s) => within(lastActive(s), 7)).length,
      tests,
      blocked: students.filter((s) => s.disabled).length,
      paid: students.filter(isPaidProfile).length,
      top,
      depts
    }
  }, [students])

  const shown = useMemo(() => {
    if (!students) return []
    const needle = q.trim().toLowerCase()
    const list = [...students].sort((a, b) => (lastActive(b) || '') .localeCompare(lastActive(a) || ''))
    if (!needle) return list
    const digits = needle.replace(/\D/g, '')
    return list.filter(
      (s) =>
        (s.username || '').toLowerCase().includes(needle) ||
        (s.email || '').toLowerCase().includes(needle) ||
        (s.department || '').toLowerCase().includes(needle) ||
        (digits &&
          (String(s.phoneNumber || '').replace(/\D/g, '').includes(digits) ||
            normalizePhone(s.phoneNumber).includes(digits) ||
            normalizePhone(s.phoneNumber).includes(normalizePhone(digits))))
    )
  }, [students, q])

  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/" replace />

  function patchStudent(uid, patch) {
    setStudents((list) => list.map((s) => (s.uid === uid ? { ...s, ...patch } : s)))
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-7 py-8 sm:py-12">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Admin</div>
      <h1 className="font-display text-2xl sm:text-3xl font-semibold mb-1">Students and activity</h1>
      <p className="text-sm text-graphite/60 mb-7">Only admin accounts can see this page. Be careful with what you see here: it is private student information.</p>

      <div className="flex flex-wrap gap-2 mb-6">
        <Link to="/admin/inbox" className="press bg-cobalt text-white text-sm font-medium px-4 py-2.5 rounded inline-flex items-center gap-2" data-testid="inbox-link">
          Inbox
          {unread > 0 && <span className="bg-flame text-white text-[11px] font-mono rounded-full px-2 py-0.5" data-testid="inbox-count">{unread}</span>}
        </Link>
      </div>

      <AppSettings />

      <PromotersPanel data={promo} reload={reloadPromo} />

      {error && <div className="text-rose text-sm mb-5" data-testid="admin-error">{error}</div>}
      {!students && !error && <div className="text-sm text-graphite/60">Loading students…</div>}

      {stats && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6" data-testid="admin-stats">
            <Stat label="Students" value={stats.total} id="total" />
            <Stat label="Joined this week" value={stats.new7} id="new7" />
            <Stat label="Active this week" value={stats.active7} id="active7" />
            <Stat label="Tests taken" value={stats.tests} id="tests" />
            <Stat label="Paid plan" value={stats.paid} id="paid" />
            <Stat label="Blocked" value={stats.blocked} id="blocked" />
          </section>

          {stats.top.length > 0 && (
            <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6">
              <h2 className="font-display text-base font-semibold mb-3">Most added courses</h2>
              <div className="space-y-2">
                {stats.top.map(([code, n]) => (
                  <div key={code} className="flex items-center gap-3 text-sm">
                    <span className="w-20 font-mono text-xs text-cobalt-deep shrink-0">{code}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-paper-2 overflow-hidden">
                      <div className="h-full bg-cobalt rounded-full" style={{ width: `${Math.max(4, (n / stats.top[0][1]) * 100)}%` }} />
                    </div>
                    <span className="w-8 text-right font-mono text-xs">{n}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6" data-testid="admin-faculties">
            <h2 className="font-display text-base font-semibold mb-1">Students by faculty</h2>
            <p className="text-xs text-graphite/55 mb-4">Tap a faculty to see its departments. Departments are what students typed themselves.</p>
            <div className="space-y-2">
              {stats.faculties.map((f) => (
                <details key={f.name} className="group border border-line rounded-xl" data-testid="faculty-row">
                  <summary className="list-none cursor-pointer px-4 py-3 flex items-center gap-3">
                    <span className="text-graphite/40 group-open:rotate-90 transition-transform text-xs" aria-hidden="true">▶</span>
                    <span className="flex-1 min-w-0">
                      <span className="flex justify-between gap-3 text-sm">
                        <span className="font-medium truncate">{f.name}</span>
                        <span className="font-mono text-xs shrink-0" data-testid="faculty-count">{f.n} <span className="text-graphite/45">· {Math.round((f.n / stats.total) * 100)}%</span></span>
                      </span>
                      <span className="block h-2 rounded-full bg-paper-2 overflow-hidden mt-2">
                        <span className="block h-full bg-cobalt rounded-full" style={{ width: `${Math.max(3, (f.n / stats.faculties[0].n) * 100)}%` }} />
                      </span>
                    </span>
                  </summary>
                  <div className="px-4 pb-4 pt-1 text-sm" data-testid="faculty-depts">
                    {f.paid > 0 && <div className="text-xs text-graphite/60 mb-2">{f.paid} on the paid plan</div>}
                    {f.depts.length === 0 && <div className="text-graphite/55 text-xs">No department entered yet.</div>}
                    <ul>
                      {f.depts.map((d) => (
                        <li key={d.name} className="flex justify-between border-b border-line/60 py-1.5">
                          <span className="truncate pr-3">{d.name}</span>
                          <span className="font-mono text-xs">{d.n}</span>
                        </li>
                      ))}
                      {f.depts.length > 0 && f.noDept > 0 && (
                        <li className="flex justify-between py-1.5 text-graphite/55">
                          <span>No department given</span>
                          <span className="font-mono text-xs">{f.noDept}</span>
                        </li>
                      )}
                    </ul>
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section className="bg-white border border-line rounded-2xl overflow-hidden mb-6">
            <div className="p-4 sm:p-5 border-b border-line">
              <label className="block">
                <span className="sr-only">Search students</span>
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, phone number, email or department"
                  className="w-full border border-line rounded px-3.5 py-2.5 text-sm focus:outline-none focus:border-cobalt"
                  data-testid="admin-search"
                />
              </label>
              <div className="text-xs text-graphite/50 mt-2">{shown.length} of {students.length} students, most recently active first</div>
            </div>
            {shown.length === 0 && <div className="p-6 text-sm text-graphite/60">No students match that search.</div>}
            <ul>
              {shown.map((s) => (
                <li key={s.uid} className="border-t border-line first:border-t-0">
                  <button
                    onClick={() => setOpenId(openId === s.uid ? null : s.uid)}
                    className="w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-paper-2/60"
                    aria-expanded={openId === s.uid}
                    data-testid="student-row"
                  >
                    <span className="min-w-0">
                      <span className="font-medium text-sm block truncate">
                        {s.username || 'No name'}
                        {isPaidProfile(s) && <span className="ml-2 text-[11px] font-mono text-cobalt-deep">PAID</span>}
                        {s.disabled && <span className="ml-2 text-[11px] font-mono text-rose">BLOCKED</span>}
                        {s.mustChangePassword && <span className="ml-2 text-[11px] font-mono text-flame">TEMP PASSWORD</span>}
                      </span>
                      <span className="text-xs text-graphite/55 block truncate">{s.phoneNumber || 'no number'} · {s.faculty || 'no faculty yet'}</span>
                    </span>
                    <span className="text-right shrink-0 text-xs text-graphite/55">
                      <span className="block">{testsOf(s).length} test{testsOf(s).length === 1 ? '' : 's'}</span>
                      <span className="block">{ago(lastActive(s))}</span>
                    </span>
                  </button>
                  {openId === s.uid && (
                    <StudentPanel
                      s={s}
                      promoter={promo.promoters.find((x) => x.uid === s.uid) || null}
                      referrer={s.referredBy ? promo.promoters.find((x) => x.uid === s.referredBy) || null : null}
                      onPromoChange={reloadPromo}
                      onChange={(p) => patchStudent(s.uid, p)}
                      onDeleted={() => { setStudents((list) => list.filter((x) => x.uid !== s.uid)); setOpenId(null) }}
                      onLog={() => loadAdminLog().then(setLog).catch(() => {})}
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-line rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold mb-3">Recent admin actions</h2>
            {log.length === 0 ? (
              <p className="text-sm text-graphite/60">Nothing yet. Password resets, blocks, plan changes and deletions will be listed here.</p>
            ) : (
              <ul className="text-sm divide-y divide-line">
                {log.map((l) => {
                  const target = (students || []).find((s) => s.uid === l.target)
                  const by = (students || []).find((s) => s.uid === l.by)
                  return (
                    <li key={l.id} className="py-2 flex flex-wrap justify-between gap-x-4">
                      <span>
                        <span className="font-medium">{l.action}</span> for {target ? target.username : l.targetName || l.target}
                        {l.amountNgn ? <span className="text-graphite/70"> (₦{Number(l.amountNgn).toLocaleString('en-NG')})</span> : null}
                        <span className="text-graphite/50"> by {l.by === 'paystack' ? 'Paystack' : by ? by.username : 'admin'}</span>
                      </span>
                      <span className="text-xs text-graphite/50">{l.at ? new Date(l.at).toLocaleString('en-GB') : ''}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}

/** App-wide switches: free mode (every paywall off) and the exam countdown. */
function AppSettings() {
  const { appConfig, configError } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null) // { ok, text }
  const [date, setDate] = useState(appConfig.examDate)
  const [label, setLabel] = useState(appConfig.examLabel)
  const free = appConfig.freeMode

  // Keep the boxes in step when the saved settings arrive or change.
  useEffect(() => setDate(appConfig.examDate), [appConfig.examDate])
  useEffect(() => setLabel(appConfig.examLabel), [appConfig.examLabel])

  async function save(settings, okText) {
    setBusy(true)
    setMsg(null)
    try {
      await adminSetAppConfig(settings)
      setMsg({ ok: true, text: okText })
      setConfirming(false)
    } catch (e) {
      setMsg({ ok: false, text: friendlyAdminError(e) })
    }
    setBusy(false)
  }

  const left = daysUntil(appConfig.examDate)

  return (
    <section className="grid md:grid-cols-2 gap-4 mb-6" data-testid="app-settings">
      {configError && (
        <div className="md:col-span-2 rounded-lg bg-flame-pale text-sm px-4 py-3" data-testid="settings-rules-warning">
          Students cannot receive these settings yet. Publish the updated Firestore rules (step 1 in FREE_MODE_SETUP.md), then reload.
        </div>
      )}

      <div className={`rounded-2xl border p-5 sm:p-6 ${free ? 'bg-mint/10 border-mint' : 'bg-white border-line'}`} data-testid="free-mode-card">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-display text-base font-semibold">Free mode</h2>
          <span className={`text-[11px] font-mono font-medium px-2 py-1 rounded ${free ? 'bg-mint text-white' : 'bg-paper-2 text-graphite/70'}`} data-testid="free-mode-state">
            {free ? 'ON: everything is free' : 'OFF: paywalls active'}
          </span>
        </div>
        <p className="text-sm text-graphite/70 mb-4">
          {free
            ? 'Every student can open every topic and take every course test. No payment screens are shown.'
            : 'Students get the first topic of each course free. Later topics and course tests need the paid plan.'}
        </p>

        {!confirming ? (
          <button onClick={() => { setConfirming(true); setMsg(null) }} className={`press text-sm font-medium px-4 py-2.5 rounded ${free ? 'border border-line bg-white' : 'bg-cobalt text-white'}`} data-testid="free-mode-toggle">
            {free ? 'Turn free mode off (bring paywalls back)' : 'Turn free mode on (make everything free)'}
          </button>
        ) : (
          <div className="rounded-lg border border-line bg-white p-4" data-testid="free-mode-confirm">
            <p className="text-sm mb-3">
              {free
                ? 'Bring the paywalls back for everyone? Students who paid keep their plan. Everyone else goes back to one free topic per course.'
                : 'Make the whole app free for everyone right now? You can switch it off again at any time.'}
            </p>
            <div className="flex gap-2">
              <button disabled={busy} onClick={() => save({ freeMode: !free }, free ? 'Free mode is off. Paywalls are back.' : 'Free mode is on. Everything is free.')} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="free-mode-go">
                {busy ? 'Saving…' : free ? 'Yes, turn it off' : 'Yes, make it free'}
              </button>
              <button disabled={busy} onClick={() => setConfirming(false)} className="press text-sm font-medium px-4 py-2.5 rounded border border-line">Cancel</button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-line p-5 sm:p-6" data-testid="exam-card">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-display text-base font-semibold">Exam countdown</h2>
          <span className="text-[11px] font-mono font-medium px-2 py-1 rounded bg-paper-2 text-graphite/70">
            {left === null ? 'Hidden' : left < 0 ? 'Date has passed' : left === 0 ? 'Today' : `${left} days to go`}
          </span>
        </div>
        <p className="text-sm text-graphite/70 mb-3">
          {left !== null && left >= 0 ? `Students see: ${appConfig.examLabel} start ${formatExamDate(appConfig.examDate)}.` : 'Students see no countdown right now.'}
        </p>
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <label className="text-xs text-graphite/60">
            Exam start date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block w-full border border-line rounded px-3 py-2 text-sm text-graphite" data-testid="exam-date-input" />
          </label>
          <label className="text-xs text-graphite/60">
            Name shown to students
            <input type="text" maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} className="mt-1 block w-full border border-line rounded px-3 py-2 text-sm text-graphite" data-testid="exam-label-input" />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy || !date || !label.trim()} onClick={() => save({ examDate: date, examLabel: label.trim() }, 'Countdown saved.')} className="press bg-cobalt text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="exam-save">
            Save countdown
          </button>
          <button disabled={busy || left === null} onClick={() => save({ examDate: '' }, 'Countdown hidden.')} className="press text-sm font-medium px-4 py-2.5 rounded border border-line disabled:opacity-50" data-testid="exam-hide">
            Hide countdown
          </button>
        </div>
      </div>

      {msg && (
        <div className={`md:col-span-2 text-sm ${msg.ok ? 'text-mint' : 'text-rose'}`} data-testid="settings-msg" role="status">{msg.text}</div>
      )}
    </section>
  )
}

const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`

/** Everything about promoters: who they are, what they are owed, and a button to record a payout. */
function PromotersPanel({ data, reload }) {
  const { appConfig } = useAuth()
  const [open, setOpen] = useState(null)
  const [rate, setRate] = useState(String(appConfig.promoterRate))
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [confirmPay, setConfirmPay] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  useEffect(() => setRate(String(appConfig.promoterRate)), [appConfig.promoterRate])

  const rows = data.promoters
    .map((p) => {
      const refs = data.referrals.filter((r) => r.promoterUid === p.uid)
      const pays = data.payouts.filter((x) => x.promoterUid === p.uid).sort((a, b) => String(b.at).localeCompare(String(a.at)))
      return { ...p, refs, pays, ...balanceOf(refs, pays) }
    })
    .sort((a, b) => b.outstanding - a.outstanding || String(a.username).localeCompare(String(b.username)))
  const owed = rows.reduce((a, r) => a + r.outstanding, 0)

  async function run(fn, okText) {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, text: okText })
      setConfirmPay(false)
      setAmount('')
      setNote('')
      await reload()
    } catch (e) {
      setMsg({ ok: false, text: friendlyAdminError(e) })
    }
    setBusy(false)
  }

  return (
    <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6" data-testid="promoters-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
        <h2 className="font-display text-base font-semibold">Promoters</h2>
        <span className="text-sm" data-testid="promoters-owed">You owe promoters <span className="font-semibold">{naira(owed)}</span> in total</span>
      </div>
      <p className="text-xs text-graphite/55 mb-4">To make someone a promoter, open their name in the student list below and press Make promoter. A promoter earns once per student, on that student's first paid upgrade or Paystack payment.</p>

      <div className="flex flex-wrap items-end gap-2 mb-5 rounded-lg bg-paper-2/60 p-3">
        <label className="text-xs text-graphite/60">
          A promoter earns (₦) per student's first payment
          <input value={rate} onChange={(e) => setRate(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="mt-1 block w-32 border border-line rounded px-3 py-2 text-sm text-graphite bg-white" data-testid="rate-input" />
        </label>
        <button disabled={busy || !rate || Number(rate) === appConfig.promoterRate} onClick={() => run(() => adminSetAppConfig({ promoterRate: Number(rate) }), `Promoters now earn ${naira(rate)} on each new first payment. Earlier commissions keep the amount they were earned at.`)} className="press bg-cobalt text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="rate-save">
          Save amount
        </button>
      </div>

      {rows.length === 0 && <p className="text-sm text-graphite/60" data-testid="promoters-empty">No promoters yet.</p>}
      <ul className="divide-y divide-line border border-line rounded-xl overflow-hidden">
        {rows.map((p) => (
          <li key={p.uid} data-testid="promoter-row">
            <button onClick={() => { setOpen(open === p.uid ? null : p.uid); setConfirmPay(false); setMsg(null); setAmount(String(p.outstanding || '')) }} className="w-full text-left px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 hover:bg-paper-2/50">
              <span className="font-medium text-sm">{p.username}{!p.active && <span className="ml-2 text-[11px] font-mono text-rose">ENDED</span>}</span>
              <span className="font-mono text-xs text-cobalt-deep">{p.code}</span>
              <span className="text-xs text-graphite/60">{p.signedUp} signed up · {p.paid} paid</span>
              <span className="ml-auto text-sm">Owed <span className={`font-semibold ${p.outstanding > 0 ? 'text-flame' : ''}`} data-testid="promoter-owed">{naira(p.outstanding)}</span></span>
              {!p.bank && <span className="text-[11px] text-graphite/50 w-full sm:w-auto">no bank details yet</span>}
            </button>
            {open === p.uid && (
              <div className="px-4 pb-4 bg-paper-2/40 text-sm" data-testid="promoter-detail">
                <dl className="grid sm:grid-cols-3 gap-3 py-3">
                  <div><dt className="text-xs text-graphite/55">Earned so far</dt><dd className="font-semibold">{naira(p.earned)}</dd></div>
                  <div><dt className="text-xs text-graphite/55">Paid to them</dt><dd className="font-semibold">{naira(p.paidOut)}</dd></div>
                  <div><dt className="text-xs text-graphite/55">Still owed</dt><dd className="font-semibold text-flame">{naira(p.outstanding)}</dd></div>
                </dl>
                <div className="rounded-lg border border-line bg-white p-3 mb-3" data-testid="promoter-bank">
                  <div className="text-xs text-graphite/55 mb-1">Pay to</div>
                  {p.bank ? (
                    <div><span className="font-mono text-base font-semibold select-all">{p.bank.accountNumber}</span> · {p.bank.bankName}<div className="text-graphite/70">{p.bank.accountName}</div></div>
                  ) : (
                    <div className="text-graphite/60">They have not added their bank details yet. Send them a message from the inbox.</div>
                  )}
                </div>
                {p.pays.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs font-medium text-graphite/70 mb-1">Payments you recorded</div>
                    <ul className="text-xs text-graphite/70">{p.pays.map((x) => <li key={x.id} className="flex justify-between border-b border-line/60 py-1"><span>{naira(x.amount)}{x.note ? ` · ${x.note}` : ''}</span><span>{x.at ? fmtDate(x.at) : ''}</span></li>)}</ul>
                  </div>
                )}
                <div className="mb-3">
                  <div className="text-xs font-medium text-graphite/70 mb-1">Students they brought ({p.refs.length})</div>
                  {p.refs.length === 0 ? <div className="text-xs text-graphite/55">None yet.</div> : (
                    <ul className="text-xs text-graphite/70 max-h-48 overflow-auto">{[...p.refs].sort((a, b) => String(b.joinedAt).localeCompare(String(a.joinedAt))).map((r) => <li key={r.studentUid} className="flex justify-between border-b border-line/60 py-1"><span>{r.studentName}</span><span className={r.paid ? 'text-mint font-medium' : ''}>{r.paid ? `Paid · earned ${naira(r.commission)}` : 'Not paid yet'}</span></li>)}</ul>
                  )}
                </div>
                {p.outstanding > 0 && !confirmPay && (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="text-xs text-graphite/60">Amount you paid (₦)
                      <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="mt-1 block w-32 border border-line rounded px-3 py-2 text-sm text-graphite bg-white" data-testid="payout-amount" />
                    </label>
                    <label className="text-xs text-graphite/60">Note (optional)
                      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} className="mt-1 block w-44 border border-line rounded px-3 py-2 text-sm text-graphite bg-white" placeholder="e.g. bank transfer" />
                    </label>
                    <button disabled={!amount || Number(amount) < 1 || Number(amount) > p.outstanding} onClick={() => setConfirmPay(true)} className="press bg-cobalt text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="payout-start">Record payout</button>
                  </div>
                )}
                {confirmPay && (
                  <div className="rounded-lg border border-line bg-white p-3" data-testid="payout-confirm">
                    <p className="mb-2">Confirm you have already sent <b>{naira(amount)}</b> to {p.username}. This clears {naira(amount)} from what you owe them and cannot be undone.</p>
                    <div className="flex gap-2">
                      <button disabled={busy} onClick={() => run(() => adminRecordPayout(p.uid, Number(amount), note), `Recorded ${naira(amount)} paid to ${p.username}.`)} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="payout-go">{busy ? 'Saving…' : 'Yes, I have paid them'}</button>
                      <button onClick={() => setConfirmPay(false)} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
                    </div>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to={`/admin/inbox?to=${p.uid}`} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded">Message</Link>
                  {p.active
                    ? <button disabled={busy} onClick={() => run(() => adminRemovePromoter(p.uid), `${p.username} is no longer a promoter.`)} className="press border border-rose/40 text-rose bg-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50">Remove as promoter</button>
                    : <button disabled={busy} onClick={() => run(() => adminMakePromoter(p.uid), `${p.username} is a promoter again, with the same code.`)} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50">Make promoter again</button>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {msg && <div className={`text-sm mt-3 ${msg.ok ? 'text-mint' : 'text-rose'}`} data-testid="promoters-msg" role="status">{msg.text}</div>}
    </section>
  )
}

function Stat({ label, value, id }) {
  return (
    <div className="bg-white border border-line rounded-xl p-4" data-testid={`stat-${id}`}>
      <div className="font-display text-2xl font-bold">{value}</div>
      <div className="text-xs text-graphite/60 mt-0.5">{label}</div>
    </div>
  )
}

function StudentPanel({ s, promoter, referrer, onPromoChange, onChange, onLog, onDeleted }) {
  const [mode, setMode] = useState(null) // null | 'reset' | 'block' | 'plan' | 'delete' | 'promoter'
  const [upgradeType, setUpgradeType] = useState('') // 'purchase' (paid upgrade) | 'gift' (free upgrade)
  const [days, setDays] = useState('150') // default one semester; '' = no end date
  const [typed, setTyped] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [done, setDone] = useState(null) // { password } after a successful reset
  const tests = testsOf(s)
  const recent = [...tests].sort((a, b) => (a.takenAt < b.takenAt ? 1 : -1)).slice(0, 6)

  function startReset() {
    setPw(generateTempPassword())
    setMode('reset')
    setMsg(null)
    setDone(null)
  }

  async function doReset() {
    setBusy(true)
    setMsg(null)
    try {
      await adminResetPassword(s.uid, pw)
      onChange({ mustChangePassword: true })
      setDone({ password: pw })
      setMode(null)
      onLog()
    } catch (e) {
      setMsg(friendlyAdminError(e))
    } finally {
      setBusy(false)
    }
  }

  async function doBlock(disabled) {
    setBusy(true)
    setMsg(null)
    try {
      await adminSetDisabled(s.uid, disabled)
      onChange({ disabled })
      setMode(null)
      setMsg(disabled ? 'Blocked. They cannot log in until you unblock them.' : 'Unblocked. They can log in again.')
      onLog()
    } catch (e) {
      setMsg(friendlyAdminError(e))
    } finally {
      setBusy(false)
    }
  }

  async function doPlan(plan) {
    setBusy(true)
    setMsg(null)
    try {
      const n = plan === 'paid' && days ? Number(days) : undefined
      const res = await adminSetPlan(s.uid, plan, n, plan === 'paid' ? upgradeType : undefined)
      onChange({ plan: res.plan, planUntil: res.planUntil || null })
      setMode(null)
      const kind = res.upgradeType === 'purchase' ? 'Paid upgrade' : 'Free upgrade (gift)'
      setMsg(plan === 'paid' ? `${kind}: ${res.planUntil ? `full access until ${fmtDate(res.planUntil)}` : 'full access with no end date'}.${res.upgradeType === 'purchase' && referrer ? ` ${referrer.username} earns the referral commission if this was their first payment.` : ''}` : 'Back on the free plan.')
      onPromoChange()
      onLog()
    } catch (e) {
      setMsg(friendlyAdminError(e))
    } finally {
      setBusy(false)
    }
  }

  async function doPromoter(make) {
    setBusy(true)
    setMsg(null)
    try {
      if (make) {
        const res = await adminMakePromoter(s.uid)
        setMsg(`${s.username} is now a promoter. Their code is ${res.code}. They have been sent a message.`)
      } else {
        await adminRemovePromoter(s.uid)
        setMsg(`${s.username} is no longer a promoter. Their code stops working for new sign-ups; anything already earned is still owed.`)
      }
      setMode(null)
      onPromoChange()
      onLog()
    } catch (e) {
      setMsg(friendlyAdminError(e))
    } finally {
      setBusy(false)
    }
  }

  async function doDelete() {
    setBusy(true)
    setMsg(null)
    try {
      await adminDeleteAccount(s.uid, typed)
      onLog()
      onDeleted()
    } catch (e) {
      setMsg(friendlyAdminError(e))
      setBusy(false)
    }
  }

  const waText = done
    ? `Hello ${s.username || ''}, your Alma Online temporary password is: ${done.password}\nLog in with your phone number and this password. You will then be asked to choose your own password.`
    : ''

  return (
    <div className="px-4 sm:px-5 pb-5 pt-1 bg-paper-2/40" data-testid="student-panel">
      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-sm mb-4">
        <Row k="Phone" v={s.phoneNumber} />
        <Row k="Email" v={s.email || 'not given'} />
        <Row k="Faculty" v={s.faculty} />
        <Row k="Department" v={s.department} />
        <Row k="Joined" v={fmtDate(s.createdAt)} />
        <Row k="Last active" v={ago(lastActive(s))} />
        <Row k="Courses" v={(s.courses || []).join(', ') || 'none yet'} />
        {s.referralCode && <Row k="Referred by" v={`${referrer ? referrer.username : 'a promoter'} (code ${s.referralCode})`} />}
        {promoter && <Row k="Promoter" v={`${promoter.active ? 'Yes' : 'Ended'}, code ${promoter.code}`} />}
        <Row k="Plan" v={isPaidProfile(s) ? (s.planUntil ? `Paid until ${fmtDate(s.planUntil)}` : 'Paid, no end date') : s.plan === 'paid' ? 'Free (paid plan ended)' : 'Free'} />
      </dl>
      {recent.length > 0 && (
        <div className="mb-4">
          <div className="text-xs font-medium text-graphite/70 mb-1">Latest tests</div>
          <ul className="text-sm text-graphite/80 grid sm:grid-cols-2 gap-x-8">
            {recent.map((t, i) => (
              <li key={i} className="flex justify-between border-b border-line/60 py-1">
                <span className="font-mono text-xs text-cobalt-deep">{t.courseCode}</span>
                <span>{t.score}/100 <span className="text-xs text-graphite/50">· {fmtDate(t.takenAt)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {done && (
        <div className="rounded-lg border border-cobalt/30 bg-cobalt-pale p-4 mb-4 text-sm" data-testid="reset-done">
          <div className="font-medium mb-1">Password changed. Send this to the student:</div>
          <div className="font-mono text-base bg-white border border-line rounded px-3 py-2 inline-block select-all" data-testid="temp-password">{done.password}</div>
          <div className="text-xs text-graphite/60 mt-2">It will not be shown again. They are signed out everywhere and will be asked to choose their own password after logging in.</div>
          <div className="flex flex-wrap gap-2 mt-3">
            <a
              href={`https://wa.me/${whatsappNumber(s.phoneNumber)}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="press bg-cobalt text-white text-sm font-medium px-4 py-2.5 rounded"
            >
              Send on WhatsApp
            </a>
            <button onClick={() => navigator.clipboard && navigator.clipboard.writeText(done.password)} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded">
              Copy password
            </button>
          </div>
        </div>
      )}

      {mode === 'reset' && (
        <div className="rounded-lg border border-line bg-white p-4 mb-4" data-testid="reset-confirm">
          <div className="text-sm font-medium mb-2">Set a temporary password for {s.username}</div>
          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className="font-mono text-sm border border-line rounded px-3 py-2 w-56 focus:outline-none focus:border-cobalt"
              aria-label="Temporary password"
              data-testid="reset-input"
            />
            <button onClick={() => setPw(generateTempPassword())} className="press text-sm text-cobalt font-medium px-2 py-2">New random one</button>
          </div>
          <div className="text-xs text-graphite/55 mt-2">8 to 64 characters. They will be signed out on every device.</div>
          <div className="flex gap-2 mt-3">
            <button disabled={busy || pw.length < 8} onClick={doReset} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="reset-go">
              {busy ? 'Working…' : 'Reset password'}
            </button>
            <button onClick={() => setMode(null)} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
          </div>
        </div>
      )}

      {mode === 'block' && (
        <div className="rounded-lg border border-line bg-white p-4 mb-4 text-sm" data-testid="block-confirm">
          {s.disabled ? 'Let this student log in again?' : `Block ${s.username}? They will be logged out and cannot log in until you unblock them.`}
          <div className="flex gap-2 mt-3">
            <button disabled={busy} onClick={() => doBlock(!s.disabled)} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="block-go">
              {busy ? 'Working…' : s.disabled ? 'Yes, unblock' : 'Yes, block'}
            </button>
            <button onClick={() => setMode(null)} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
          </div>
        </div>
      )}

      {mode === 'plan' && (
        <div className="rounded-lg border border-line bg-white p-4 mb-4 text-sm" data-testid="plan-confirm">
          {isPaidProfile(s) ? `Move ${s.username} back to the free plan?` : `Upgrade ${s.username} to the paid plan. Choose the kind of upgrade:`}
          {!isPaidProfile(s) && (
            <div className="mt-3 space-y-2" role="radiogroup" aria-label="Kind of upgrade">
              <label className={`flex gap-3 items-start rounded-lg border p-3 cursor-pointer ${upgradeType === 'purchase' ? 'border-cobalt bg-cobalt-pale' : 'border-line'}`}>
                <input type="radio" name="upgrade" checked={upgradeType === 'purchase'} onChange={() => setUpgradeType('purchase')} className="mt-1" data-testid="upgrade-paid" />
                <span><span className="font-medium block">Paid upgrade</span><span className="text-graphite/65">The student has paid you (for example by transfer). {referrer ? `${referrer.username}, who referred them, earns the commission.` : 'If a promoter referred them, the promoter earns the commission.'}</span></span>
              </label>
              <label className={`flex gap-3 items-start rounded-lg border p-3 cursor-pointer ${upgradeType === 'gift' ? 'border-cobalt bg-cobalt-pale' : 'border-line'}`}>
                <input type="radio" name="upgrade" checked={upgradeType === 'gift'} onChange={() => setUpgradeType('gift')} className="mt-1" data-testid="upgrade-free" />
                <span><span className="font-medium block">Free upgrade</span><span className="text-graphite/65">A gift. No payment, and no promoter commission.</span></span>
              </label>
            </div>
          )}
          {!isPaidProfile(s) && (
            <label className="block mt-3">
              <span className="text-xs text-graphite/60 block mb-1">For how long?</span>
              <select value={days} onChange={(e) => setDays(e.target.value)} className="border border-line rounded px-3 py-2 text-sm bg-white" data-testid="plan-days">
                <option value="150">1 semester (150 days)</option>
                <option value="">No end date</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
                <option value="180">6 months</option>
                <option value="365">1 year</option>
              </select>
            </label>
          )}
          <div className="flex gap-2 mt-3">
            <button disabled={busy || (!isPaidProfile(s) && !upgradeType)} onClick={() => doPlan(isPaidProfile(s) ? 'free' : 'paid')} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="plan-go">
              {busy ? 'Working…' : isPaidProfile(s) ? 'Yes, make it free' : upgradeType ? `Yes, ${upgradeType === 'purchase' ? 'paid' : 'free'} upgrade` : 'Choose the kind of upgrade'}
            </button>
            <button onClick={() => setMode(null)} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
          </div>
        </div>
      )}

      {mode === 'promoter' && (
        <div className="rounded-lg border border-line bg-white p-4 mb-4 text-sm" data-testid="promoter-confirm">
          {promoter && promoter.active
            ? `Remove ${s.username} as a promoter? Their code stops working for new sign-ups. Everything they have already earned is still owed to them.`
            : `Make ${s.username} a promoter? They get their own referral code and link, a Promoter page, and a message from you. They will be asked to add their bank details.`}
          <div className="flex gap-2 mt-3">
            <button disabled={busy} onClick={() => doPromoter(!(promoter && promoter.active))} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="promoter-go">
              {busy ? 'Working…' : promoter && promoter.active ? 'Yes, remove' : 'Yes, make promoter'}
            </button>
            <button onClick={() => setMode(null)} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
          </div>
        </div>
      )}

      {mode === 'delete' && (
        <div className="rounded-lg border border-rose/40 bg-white p-4 mb-4 text-sm" data-testid="delete-confirm">
          <div className="font-medium text-rose mb-1">Delete {s.username || 'this student'} for good?</div>
          <p className="text-graphite/70 mb-3">Their login, progress and results are erased and cannot be brought back. They can sign up again later as a brand new student. To block someone temporarily, use Block instead.</p>
          <label className="block">
            <span className="text-xs text-graphite/60 block mb-1">
              {!s.phoneNumber && !s.username
                ? 'This account has no phone number or name (the sign-up was never finished). Type DELETE to confirm.'
                : `Type their phone number (${s.phoneNumber || 'none'}) or name (${s.username || 'none'}) to confirm`}
            </span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} className="border border-line rounded px-3 py-2 text-sm w-full max-w-xs focus:outline-none focus:border-rose" data-testid="delete-input" autoComplete="off" />
          </label>
          <div className="flex gap-2 mt-3">
            <button disabled={busy || !typed.trim()} onClick={doDelete} className="press bg-rose text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="delete-go">
              {busy ? 'Deleting…' : 'Delete account'}
            </button>
            <button onClick={() => { setMode(null); setTyped('') }} className="press border border-line text-sm px-4 py-2.5 rounded">Cancel</button>
          </div>
        </div>
      )}

      {msg && <div className="text-sm mb-3 text-graphite/80" data-testid="panel-msg">{msg}</div>}

      {!mode && (
        <div className="flex flex-wrap gap-2">
          <button onClick={startReset} className="press bg-graphite text-white text-sm font-medium px-4 py-2.5 rounded" data-testid="reset-start">
            Reset password
          </button>
          <button onClick={() => { setMode('block'); setMsg(null) }} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="block-start">
            {s.disabled ? 'Unblock' : 'Block account'}
          </button>
          <button onClick={() => { setMode('plan'); setMsg(null); setDays('150'); setUpgradeType('') }} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="plan-start">
            {isPaidProfile(s) ? 'Make free' : 'Switch to paid'}
          </button>
          <button onClick={() => { setMode('promoter'); setMsg(null) }} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="promoter-start">
            {promoter && promoter.active ? 'Remove as promoter' : 'Make promoter'}
          </button>
          <Link to={`/admin/inbox?to=${s.uid}`} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="message-start">
            Message
          </Link>
          <button onClick={() => { setMode('delete'); setMsg(null); setTyped('') }} className="press border border-rose/40 text-rose bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="delete-start">
            Delete account
          </button>
        </div>
      )}
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex gap-2 min-w-0">
      <dt className="text-graphite/50 w-20 sm:w-24 shrink-0">{k}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{v || '—'}</dd>
    </div>
  )
}
