import AvatarPicker from '../components/AvatarPicker.jsx'
import DepartmentNote from '../components/DepartmentNote.jsx'
import { matchEngineeringDepartment } from '../data/engineeringDepartments.js'
import { CgpaCard } from '../components/CampusCards.jsx'
import { effectiveLevel } from '../lib/campus.js'
import ReferralBox from '../components/ReferralBox.jsx'
import { applyReferralCode, friendlyAdminError } from '../lib/admin.js'
import { tidyCode } from '../lib/referral.js'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyAuthError } from '../lib/authErrors.js'
import { isPaidProfile } from '../lib/admin.js'
import { PAYWALL_ON, previewingAsStudent, setPreviewAsStudent } from '../data/plans.js'
import { cleanDepartment, DEPARTMENT_SUGGESTIONS, MAX_DEPARTMENT_LENGTH } from '../data/departments.js'

const seam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.changePassword) || null

async function changePassword(user, current, next) {
  const s = seam()
  if (s) return s(current, next)
  const fbUser = auth.currentUser
  const cred = EmailAuthProvider.credential(fbUser.email, current)
  await reauthenticateWithCredential(fbUser, cred) // proves it is really the student, not someone on a borrowed phone
  await updatePassword(fbUser, next)
  await setDoc(doc(db, 'users', user.uid), { mustChangePassword: false }, { merge: true })
}

const deptSeam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.saveDepartment) || null

async function saveDepartment(uid, value) {
  const s = deptSeam()
  if (s) return s(value)
  await setDoc(doc(db, 'users', uid), { department: value || null }, { merge: true })
}

function DepartmentCard({ profile, user, refreshProfile }) {
  const [value, setValue] = useState(profile?.department || '')
  const [state, setState] = useState({ busy: false, done: false, error: null })
  const changed = cleanDepartment(value) !== (profile?.department || '')
  async function save(e) {
    e.preventDefault()
    setState({ busy: true, done: false, error: null })
    try {
      await saveDepartment(user.uid, cleanDepartment(value))
      await refreshProfile()
      setState({ busy: false, done: true, error: null })
    } catch {
      setState({ busy: false, done: false, error: 'Could not save. Check your connection and try again.' })
    }
  }
  return (
    <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="department-card">
      <h2 className="font-display text-lg font-semibold mb-1">Your department</h2>
      <p className="text-xs text-graphite/55 mb-3">Optional, and it never changes your courses.</p>
      <form onSubmit={save} className="flex flex-col sm:flex-row gap-2">
        <input
          value={value}
          onChange={(e) => { setValue(e.target.value); setState({ busy: false, done: false, error: null }) }}
          list="account-department-suggestions"
          maxLength={MAX_DEPARTMENT_LENGTH}
          placeholder="Type your department"
          className="flex-1 min-w-0 border border-line rounded px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-cobalt"
          aria-label="Your department"
          data-testid="account-department-input"
          autoComplete="off"
        />
        <datalist id="account-department-suggestions">
          {(DEPARTMENT_SUGGESTIONS[profile?.faculty] || []).map((d) => <option key={d} value={d} />)}
        </datalist>
        <button type="submit" disabled={state.busy || !changed} className="press bg-cobalt text-white px-5 py-3 rounded font-medium text-sm disabled:opacity-40" data-testid="account-department-save">
          {state.busy ? 'Saving…' : 'Save'}
        </button>
      </form>
      {state.done && <div className="text-sm text-mint font-medium mt-2" data-testid="account-department-done">Saved.</div>}
      {state.error && <div className="text-sm text-rose mt-2">{state.error}</div>}
    </section>
  )
}

// A student who forgot to enter a promoter's code can still add it for 24 hours after signing up.
function LateReferral() {
  const { profile, promoter, refreshProfile } = useAuth()
  const [code, setCode] = useState('')
  const [st, setSt] = useState('empty')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const joined = profile && Date.parse(profile.createdAt)
  const hoursLeft = Number.isFinite(joined) ? 24 - (Date.now() - joined) / 3600000 : 0
  if (!profile || profile.referredBy || promoter || profile.plan === 'paid' || hoursLeft <= 0) return null
  async function add() {
    setBusy(true)
    setMsg(null)
    try {
      const r = await applyReferralCode(tidyCode(code))
      setMsg({ ok: true, text: `Done. You were referred by ${r.name}.` })
      await refreshProfile()
    } catch (e) {
      setMsg({ ok: false, text: friendlyAdminError(e) })
    }
    setBusy(false)
  }
  return (
    <section className="mb-5" data-testid="late-referral">
      <ReferralBox value={code} onChange={setCode} onStatus={setSt} compact />
      <button disabled={busy || st !== 'valid'} onClick={add} className="press -mt-2 mb-1 w-full bg-flame text-white py-3 rounded font-medium text-sm disabled:opacity-50" data-testid="late-referral-add">
        {busy ? 'Adding…' : 'Add this code'}
      </button>
      <p className="text-[11.5px] text-graphite/50 text-center">You can add a code for about {Math.max(1, Math.floor(hoursLeft))} more hour{Math.floor(hoursLeft) <= 1 ? '' : 's'}.</p>
      {msg && <div className={`text-sm mt-2 ${msg.ok ? 'text-mint' : 'text-rose'}`} role="status">{msg.text}</div>}
    </section>
  )
}

export default function Account() {
  const { user, profile, isAdmin, appConfig, promoter, refreshProfile, logOut } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ current: '', next: '', again: '' })
  const [state, setState] = useState({ busy: false, error: null, done: false })
  const must = !!profile?.mustChangePassword

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    if (form.next.length < 6) return setState({ busy: false, error: 'Your new password must be at least 6 characters.', done: false })
    if (form.next !== form.again) return setState({ busy: false, error: 'The two new passwords do not match.', done: false })
    if (form.next === form.current) return setState({ busy: false, error: 'Choose a password different from your current one.', done: false })
    setState({ busy: true, error: null, done: false })
    try {
      await changePassword(user, form.current, form.next)
      await refreshProfile()
      setForm({ current: '', next: '', again: '' })
      setState({ busy: false, error: null, done: true })
    } catch (err) {
      const code = err?.code
      const msg =
        code === 'auth/wrong-password' || code === 'auth/invalid-credential'
          ? 'Your current password is not right.'
          : friendlyAuthError(err)
      setState({ busy: false, error: msg, done: false })
    }
  }

  async function handleLogOut() {
    await logOut()
    navigate('/')
  }

  return (
    <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-10 sm:py-14">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Account</div>
      <h1 className="font-display text-2xl font-semibold mb-1">{profile?.username || 'Your account'}</h1>
      <p className="text-sm text-graphite/60 mb-1">{profile?.phoneNumber}</p>
      <p className="text-xs text-graphite/60 mb-6" data-testid="plan-line">
        Plan: <span className="font-medium">{isPaidProfile(profile) ? 'Paid' : appConfig.freeMode ? 'Free: everything is open right now' : 'Free'}</span>
        {isPaidProfile(profile) && profile?.planUntil && ` until ${new Date(profile.planUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}
        {PAYWALL_ON && !appConfig.freeMode && (
          <> · <Link to="/unlock" className="text-cobalt font-medium" data-testid="account-unlock">{isPaidProfile(profile) ? 'Add time' : 'Unlock everything'}</Link></>
        )}
      </p>

      <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="picture-card">
        <h2 className="font-display text-lg font-semibold mb-3">Your picture</h2>
        <AvatarPicker />
      </section>

      <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="track-card">
        <h2 className="font-display text-lg font-semibold mb-1">What you are studying for</h2>
        <p className="text-sm text-graphite/65 mb-3">
          Right now: <strong>{profile?.track === 'jamb' ? 'JAMB (UTME)' : profile?.track === 'postutme' ? 'Post-UTME' : 'University'}</strong>. You only see the tools for what you picked. Moving on to the next stage? Change it here and your picture, XP and badges come with you.
        </p>
        <Link to="/pick-track" className="press inline-block border-2 border-cobalt/30 text-cobalt-deep bg-cobalt-pale font-bold rounded-full px-5 py-2.5 text-sm" data-testid="change-track">Change it</Link>
      </section>

      <LateReferral />

      {isAdmin && PAYWALL_ON && (
        <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="preview-card">
          <h2 className="font-display text-lg font-semibold mb-1">See the app as a student</h2>
          <p className="text-xs text-graphite/55 mb-3">Admins can open everything. Turn this on to see the locks and the Unlock page exactly as a free student does. Only this device is affected.</p>
          <button onClick={() => { setPreviewAsStudent(!previewingAsStudent()); window.location.assign('/account') }} className="press bg-cobalt text-white px-5 py-3 rounded font-medium text-sm" data-testid="preview-toggle">
            {previewingAsStudent() ? 'Go back to admin view' : 'View as a student'}
          </button>
        </section>
      )}

      <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="level-card">
        <h2 className="font-display text-lg font-semibold mb-1">Your level and pace</h2>
        <p className="text-sm text-graphite/70">
          {effectiveLevel(profile)} level. You move up when you pass your course exams (your best score in each course counts). Picked the wrong level? <Link to="/messages" className="text-cobalt font-medium">Message us</Link> and we will fix it.
        </p>
        <p className="text-sm text-graphite/70 mt-2">
          Study pace: <span className="font-medium">{profile?.pace ? ({ intensive: 'Fast', steady: 'Steady', relaxed: 'Relaxed' }[profile.pace] || profile.pace) : 'not chosen yet'}</span>
          {' · '}<Link to="/pick-pace" className="text-cobalt font-medium">{profile?.pace ? 'Change' : 'Choose'}</Link>
        </p>
      </section>

      <CgpaCard />

      <DepartmentCard profile={profile} user={user} refreshProfile={refreshProfile} />
      {matchEngineeringDepartment(profile?.department) && (
        <section className="mb-5" data-testid="account-dept-note">
          <h2 className="font-display text-base font-semibold">About your department</h2>
          <DepartmentNote dept={matchEngineeringDepartment(profile.department)} />
        </section>
      )}

      <section className="bg-white border border-line rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold mb-1">Change password</h2>
        {must && (
          <p className="text-sm text-flame mb-3" data-testid="must-change-note">
            You are using a temporary password. Please choose your own now.
          </p>
        )}
        <form onSubmit={submit} className="space-y-4 mt-3">
          <PwField label={must ? 'Temporary password' : 'Current password'} value={form.current} onChange={update('current')} auto="current-password" testid="pw-current" />
          <PwField label="New password" value={form.next} onChange={update('next')} auto="new-password" testid="pw-new" />
          <PwField label="New password again" value={form.again} onChange={update('again')} auto="new-password" testid="pw-again" />
          {state.error && <div className="text-rose text-sm" data-testid="pw-error">{state.error}</div>}
          {state.done && <div className="text-sm text-mint font-medium" data-testid="pw-done">Password changed. Use it next time you log in.</div>}
          <button type="submit" disabled={state.busy} className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-60" data-testid="pw-submit">
            {state.busy ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </section>

      <div className="flex justify-between items-center mt-6 text-sm">
        <Link to="/" className="text-cobalt font-medium py-2">Back to dashboard</Link>
        <button onClick={handleLogOut} className="press text-graphite/60 py-2 px-2">Log out</button>
      </div>
    </div>
  )
}

function PwField({ label, value, onChange, auto, testid }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-graphite/80">{label}</span>
      <input
        type="password"
        required
        autoComplete={auto}
        value={value}
        onChange={onChange}
        data-testid={testid}
        className="mt-1.5 w-full border border-line rounded px-3.5 py-2.5 text-sm focus:outline-none focus:border-cobalt"
      />
    </label>
  )
}
