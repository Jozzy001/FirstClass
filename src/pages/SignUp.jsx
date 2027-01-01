import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { friendlyAuthError } from '../lib/authErrors.js'
import { useAuth } from '../context/AuthContext.jsx'
import ReferralBox from '../components/ReferralBox.jsx'
import { forgetLinkCode, leaveNote, linkCode, rememberLinkCode, setPendingReferral, tidyCode, tryPendingReferral } from '../lib/referral.js'

export default function SignUp() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // A shared link (…/signup?ref=ADA7K2) fills the code in by itself.
  const fromLink = params.get('ref')
  if (fromLink) rememberLinkCode(fromLink)
  const [refCode, setRefCode] = useState(() => tidyCode(fromLink) || linkCode())
  const [refState, setRefState] = useState('empty')
  const [showRef, setShowRef] = useState(() => !!(tidyCode(fromLink) || linkCode()))
  const [form, setForm] = useState({ username: '', phoneNumber: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (refState === 'invalid') return setError('That referral code is not valid. Fix it, or clear the box to sign up without one.')
    if (refState === 'checking' || refState === 'typing') return setError('Finish typing the referral code, or clear the box to sign up without one.')
    if (form.password !== form.confirm) return setError('The two passwords are not the same. Type the same password in both boxes.')
    setLoading(true)
    try {
      await signUp(form)
      if (refCode) {
        setPendingReferral(refCode)
        const r = await tryPendingReferral()
        if (r && r.ok) leaveNote({ ok: true, text: `You joined through ${r.name}. Welcome!` })
        else if (r && !r.temporary) leaveNote({ ok: false, text: `Your referral code could not be added: ${r.message} You can try again from your Account page within 24 hours.` })
      }
      forgetLinkCode()
      navigate('/pick-track')
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-[420px] bg-white border border-line rounded-2xl p-7 sm:p-8 shadow-[0_12px_32px_-18px_rgba(20,30,60,0.25)]">
        <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">
          Create account
        </div>
        <h1 className="font-display text-2xl font-semibold mb-6">Start free with Alma Online</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {showRef ? (
            <ReferralBox value={refCode} onChange={setRefCode} onStatus={setRefState} compact />
          ) : (
            <button type="button" onClick={() => setShowRef(true)} className="press text-[13px] font-medium text-cobalt py-1.5 -my-1" data-testid="referral-toggle">
              🎁 Did a promoter send you? Add their code
            </button>
          )}
          <Field label="Username" value={form.username} onChange={update('username')} required />
          <Field
            label="Phone number"
            type="tel"
            inputMode="tel"
            placeholder="0803 123 4567"
            value={form.phoneNumber}
            onChange={update('phoneNumber')}
            required
            hint="You'll log in with this number"
          />
          <Field
            label="Email"
            type="email"
            value={form.email}
            onChange={update('email')}
            hint="Optional. It helps us confirm it is you if you ask for password help."
          />
          <Field
            label="Password"
            type="password"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            required
          />
          <Field
            label="Confirm password"
            type="password"
            value={form.confirm}
            onChange={update('confirm')}
            autoComplete="new-password"
            required
            data-testid="confirm-password"
            hint={form.confirm && form.confirm !== form.password ? 'Not the same yet' : form.confirm ? 'Matches' : undefined}
          />

          {error && <div className="text-rose text-sm">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="press w-full bg-cobalt text-white py-3.5 rounded font-medium text-sm disabled:opacity-60"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
          <p className="text-[12px] text-graphite/50 leading-relaxed">
            Your progress and test results are saved to your account. Alma Online staff can see them so we can support you. We never show your password to anyone.
          </p>
        </form>
        <p className="text-sm text-graphite/60 mt-6 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-cobalt font-medium inline-block py-2 px-1">Log in</Link>
        </p>
      </div>
    </div>
  )
}

function Field({ label, hint, ...inputProps }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-graphite/80">{label}</span>
      <input
        {...inputProps}
        className="mt-1.5 w-full border border-line rounded px-3.5 py-2.5 text-sm focus:outline-none focus:border-cobalt"
      />
      {hint && <span className="block text-[11.5px] text-graphite/50 mt-1">{hint}</span>}
    </label>
  )
}
