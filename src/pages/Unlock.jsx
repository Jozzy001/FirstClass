import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isPaidProfile } from '../lib/admin.js'
import { PAYWALL_ON } from '../data/plans.js'
import { formatNaira, friendlyPayError, payQuote, payStart } from '../lib/pay.js'
import { whatsappLink, SUPPORT_PHONE_DISPLAY } from '../lib/support.js'
import { BANK, bankReady } from '../data/bank.js'
import PriceTag from '../components/PriceTag.jsx'

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Unlock() {
  const { profile, appConfig } = useAuth()
  const [params] = useSearchParams()
  const course = params.get('course')
  const why = params.get('why')
  const [quote, setQuote] = useState({ state: 'loading' }) // loading | ready | off
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const paid = isPaidProfile(profile)

  useEffect(() => {
    let live = true
    payQuote()
      .then((q) => live && setQuote({ state: 'ready', ...q }))
      .catch(() => live && setQuote({ state: 'off' }))
    return () => { live = false }
  }, [])

  async function pay() {
    setBusy(true)
    setError(null)
    try {
      const { url } = await payStart()
      window.location.assign(url)
    } catch (e) {
      setError(friendlyPayError(e))
      setBusy(false)
    }
  }

  const help = whatsappLink(`Hello, I want to unlock Alma Online. My name is ${profile?.username || ''} and my number is ${profile?.phoneNumber || ''}.`)
  const stuck = whatsappLink(`Hello, I paid for Alma Online but it is still locked. My name is ${profile?.username || ''} and my number is ${profile?.phoneNumber || ''}.`)

  if (appConfig.freeMode && PAYWALL_ON) {
    return (
      <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-12 text-center" data-testid="unlock-freemode">
        <h1 className="font-display text-2xl font-semibold mb-2">Alma Online is free right now</h1>
        <p className="text-sm text-graphite/65 mb-6">Every topic and every course test is open to you. Enjoy, and keep going. We will tell you before anything changes.</p>
        <Link to={course ? `/course/${course}` : '/'} className="text-cobalt font-medium">{course ? `Back to ${course}` : 'Back to dashboard'}</Link>
      </div>
    )
  }

  if (!PAYWALL_ON) {
    return (
      <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-12 text-center" data-testid="unlock-free">
        <h1 className="font-display text-2xl font-semibold mb-2">Everything is open right now</h1>
        <p className="text-sm text-graphite/65 mb-6">Alma Online is free while it's new. We'll tell you before anything changes.</p>
        <Link to="/" className="text-cobalt font-medium">Back to dashboard</Link>
      </div>
    )
  }

  return (
    <div className="max-w-[520px] mx-auto px-5 sm:px-7 py-10 sm:py-14">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Unlock</div>
      <h1 className="font-display text-2xl font-semibold mb-2">{paid ? 'You have the full plan' : 'Unlock every topic and test'}</h1>
      {!paid && (
        <p className="text-sm text-graphite/65 mb-6" data-testid="unlock-why">
          {why === 'test'
            ? 'Course tests, scored out of 100 and counted toward your CGPA, are part of the full plan.'
            : 'You have used the free topic. The full plan opens every remaining topic in all your courses.'}
        </p>
      )}

      <section className="bg-white border border-line rounded-2xl p-6 mb-5" data-testid="unlock-card">
        <ul className="text-sm space-y-2.5 mb-5">
          <li className="flex gap-2"><span className="text-mint" aria-hidden="true">✓</span> Every lesson and practice set in every course</li>
          <li className="flex gap-2"><span className="text-mint" aria-hidden="true">✓</span> Timed course tests, scored out of 100, counted toward your CGPA</li>
          <li className="flex gap-2"><span className="text-mint" aria-hidden="true">✓</span> Weak-topic tracking across all topics</li>
        </ul>

        {paid && (
          <div className="rounded-lg bg-cobalt-pale text-sm px-4 py-3 mb-4" data-testid="unlock-paid">
            You're on the paid plan{profile?.planUntil ? ` until ${fmtDate(profile.planUntil)}` : ' with no end date'}.
          </div>
        )}

        {quote.state === 'loading' && <div className="text-sm text-graphite/55" data-testid="unlock-loading">Checking the price…</div>}

        {quote.state === 'ready' && (
          <>
            <PriceTag price={quote.priceNgn} days={quote.days} testid="unlock-price" />
            <p className="text-xs text-graphite/55 mt-2 mb-4">One payment, no subscription. It does not renew by itself.{paid && ' Paying again adds more time on top of what you have left.'}</p>
            <button onClick={pay} disabled={busy} className="press w-full bg-flame text-white py-3.5 rounded font-medium text-sm disabled:opacity-60" data-testid="unlock-pay">
              {busy ? 'Opening payment…' : paid ? 'Add another semester' : `Pay ${formatNaira(quote.priceNgn)} with Paystack`}
            </button>
            <p className="text-xs text-graphite/50 mt-2.5 text-center">Card, bank transfer or USSD, through Paystack.</p>
          </>
        )}

        {quote.state === 'off' && bankReady() && (
          <div data-testid="unlock-transfer">
            <PriceTag testid="unlock-price" />
            <p className="text-xs text-graphite/55 mt-2 mb-4">One payment, no subscription. It does not renew by itself.</p>
            <div className="rounded-lg border border-line bg-paper px-4 py-3 text-sm mb-4" data-testid="bank-details">
              <div className="text-xs text-graphite/55 mb-1">Send {formatNaira(BANK.PRICE_NGN)} by bank transfer to</div>
              <div className="font-mono text-lg font-semibold tracking-wide select-all" data-testid="bank-number">{BANK.ACCOUNT_NUMBER}</div>
              <div className="font-medium">{BANK.ACCOUNT_NAME}</div>
              <div className="text-graphite/65">{BANK.BANK_NAME}</div>
              <button onClick={() => { try { navigator.clipboard.writeText(BANK.ACCOUNT_NUMBER) } catch { /* copy not available */ } }} className="press text-cobalt font-medium text-xs mt-2 py-1">Copy account number</button>
            </div>
            <ol className="text-sm text-graphite/75 space-y-1.5 mb-4 list-decimal pl-5">
              <li>Make the transfer from your bank app.</li>
              <li>Send your receipt to <span className="font-medium">{SUPPORT_PHONE_DISPLAY}</span> on WhatsApp. The green button below does it for you.</li>
              <li>Your account usually unlocks within a few minutes.</li>
            </ol>
            <a href={whatsappLink(`Hello, I have paid ${formatNaira(BANK.PRICE_NGN)} for Alma Online. My username is ${profile?.username || ''} and my phone number is ${profile?.phoneNumber || ''}. Here is my payment screenshot.`)} target="_blank" rel="noopener noreferrer" className="press block text-center bg-mint text-white py-3.5 rounded font-medium text-sm" data-testid="unlock-paid-whatsapp">
              I have paid: send screenshot on WhatsApp
            </a>
          </div>
        )}
        {quote.state === 'off' && !bankReady() && (
          <div data-testid="unlock-off">
            <p className="text-sm text-graphite/70 mb-3">Online payment is not open yet. You can pay by bank transfer and we will unlock you.</p>
            <a href={help} target="_blank" rel="noopener noreferrer" className="press block text-center bg-cobalt text-white py-3.5 rounded font-medium text-sm">Message us on WhatsApp</a>
          </div>
        )}

        {error && <div className="text-rose text-sm mt-3" data-testid="unlock-error">{error}</div>}
      </section>

      <p className="text-xs text-graphite/55 mb-5">
        Paid but still locked?{' '}
        <a href={stuck} target="_blank" rel="noopener noreferrer" className="text-cobalt font-medium">Message us on WhatsApp</a>.
      </p>
      <Link to={course ? `/course/${course}` : '/'} className="text-cobalt font-medium text-sm">{course ? `Back to ${course}` : 'Back to dashboard'}</Link>
    </div>
  )
}
