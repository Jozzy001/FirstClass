import React, { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  adminDeleteAccount,
  adminResetPassword,
  adminSetDisabled,
  adminSetPlan,
  friendlyAdminError,
  generateTempPassword,
  isPaidProfile,
  loadAdminLog,
  loadStudents,
  whatsappNumber
} from '../lib/admin.js'
import { normalizePhone } from '../lib/phone.js'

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
  const { user, isAdmin } = useAuth()
  const [students, setStudents] = useState(null)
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
  }, [isAdmin])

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

function Stat({ label, value, id }) {
  return (
    <div className="bg-white border border-line rounded-xl p-4" data-testid={`stat-${id}`}>
      <div className="font-display text-2xl font-bold">{value}</div>
      <div className="text-xs text-graphite/60 mt-0.5">{label}</div>
    </div>
  )
}

function StudentPanel({ s, onChange, onLog, onDeleted }) {
  const [mode, setMode] = useState(null) // null | 'reset' | 'block' | 'plan' | 'delete'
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
      const res = await adminSetPlan(s.uid, plan, n)
      onChange({ plan: res.plan, planUntil: res.planUntil || null })
      setMode(null)
      setMsg(plan === 'paid' ? (res.planUntil ? `Paid plan switched on until ${fmtDate(res.planUntil)}.` : 'Paid plan switched on, with no end date.') : 'Back on the free plan.')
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
    ? `Hello ${s.username || ''}, your FirstClass temporary password is: ${done.password}\nLog in with your phone number and this password. You will then be asked to choose your own password.`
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
          {isPaidProfile(s) ? `Move ${s.username} back to the free plan?` : `Switch ${s.username} to the paid plan? No payment is taken.`}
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
            <button disabled={busy} onClick={() => doPlan(isPaidProfile(s) ? 'free' : 'paid')} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded disabled:opacity-50" data-testid="plan-go">
              {busy ? 'Working…' : isPaidProfile(s) ? 'Yes, make it free' : 'Yes, switch to paid'}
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
            <span className="text-xs text-graphite/60 block mb-1">Type their phone number ({s.phoneNumber || 'none'}) or name ({s.username || 'none'}) to confirm</span>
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
          <button onClick={() => { setMode('plan'); setMsg(null); setDays('') }} className="press border border-line bg-white text-sm font-medium px-4 py-2.5 rounded" data-testid="plan-start">
            {isPaidProfile(s) ? 'Make free' : 'Switch to paid'}
          </button>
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
