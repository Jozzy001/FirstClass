import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyAuthError } from '../lib/authErrors.js'
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, emailLink, whatsappLink } from '../lib/support.js'

export default function Login() {
  const { user, logIn } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || '/'
  const [form, setForm] = useState({ phoneNumber: '', password: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showPw, setShowPw] = useState(false)

  if (user) return <Navigate to={from} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await logIn(form)
      navigate(from, { replace: true })
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="night-glow min-h-[calc(100vh-56px)] flex flex-col items-center justify-center px-5 py-10 sm:py-14">
      <div className="w-full max-w-[420px] text-white mb-6 rise" style={{ '--i': 0 }}>
        <span className="chip bg-zest text-night mb-3">Alma Online</span>
        <div className="font-display text-[30px] sm:text-[34px] font-extrabold leading-[1.05]">Welcome back. <span className="text-zest">Let's keep your streak alive.</span></div>
      </div>
      <div className="w-full max-w-[420px] bg-white border border-line rounded-3xl p-7 sm:p-9 shadow-pop rise" style={{ '--i': 1 }}>
        <h1 className="font-display text-[22px] font-semibold leading-tight">Log in</h1>
        <p className="text-sm text-graphite/60 mt-1.5 mb-6">Use the phone number you signed up with.</p>
        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="text-[13px] font-medium text-graphite/80">Phone number</span>
            <input
              type="tel"
              inputMode="tel"
              placeholder="0803 123 4567"
              required
              autoComplete="tel"
              value={form.phoneNumber}
              onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
              className="mt-1.5 w-full border border-line rounded-lg px-4 py-3 text-[15px] focus:outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/15"
            />
          </label>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="login-password" className="text-[13px] font-medium text-graphite/80">Password</label>
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                aria-expanded={showHelp}
                aria-controls="forgot-help"
                className="text-[13px] text-cobalt font-medium py-1.5 -my-1.5 px-1 -mx-1"
                data-testid="forgot-toggle"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full border border-line rounded-lg pl-4 pr-16 py-3 text-[15px] focus:outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/15"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                aria-pressed={showPw}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[13px] text-graphite/60 font-medium px-3 py-2.5"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {showHelp && (
            <div id="forgot-help" className="feedback-in rounded-lg bg-paper-2 border border-line px-4 py-3.5 text-[13px] text-graphite/70" data-testid="forgot-help">
              <div className="font-medium text-graphite/90 mb-1">Reset your password</div>
              Message us with the phone number you signed up with and we will help you get back in.
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                <a
                  href={whatsappLink('Hello Alma Online support, I forgot my password. My sign-up phone number is: ')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cobalt font-medium py-1.5 inline-block"
                >
                  WhatsApp {SUPPORT_PHONE_DISPLAY}
                </a>
                <a
                  href={emailLink('Alma Online: password help', 'Hello, I forgot my Alma Online password. My sign-up phone number is: ')}
                  className="text-cobalt font-medium py-1.5 inline-block break-all"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>
          )}

          {error && <div className="text-rose text-sm" role="alert">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="press w-full bg-cobalt text-white py-3.5 rounded-lg font-medium text-[15px] disabled:opacity-60"
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="text-sm text-graphite/60 mt-6 text-center">
          New here? <Link to="/signup" className="text-cobalt font-medium inline-block py-2 px-1">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
