import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyPayError, payVerify } from '../lib/pay.js'
import { whatsappLink } from '../lib/support.js'

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const TRIES = 6
const WAIT_MS = 2500

// Paystack sends the student back here after paying. We ask the server to check the payment (safe to repeat:
// each payment unlocks only once), then reload the student's profile so the lock lifts straight away.
export default function PaymentDone() {
  const { profile, refreshProfile } = useAuth()
  const [params] = useSearchParams()
  const reference = params.get('reference') || params.get('trxref') || ''
  const [state, setState] = useState({ phase: 'checking' }) // checking | paid | pending | failed | error
  const ran = useRef(false)

  async function check(auto) {
    setState({ phase: 'checking' })
    try {
      for (let i = 0; i < (auto ? TRIES : 1); i++) {
        const out = await payVerify(reference)
        if (out.status === 'paid') {
          await refreshProfile()
          setState({ phase: 'paid', planUntil: out.planUntil })
          return
        }
        if (out.status === 'failed') return setState({ phase: 'failed' })
        if (i < TRIES - 1 && auto) await new Promise((r) => setTimeout(r, WAIT_MS))
      }
      setState({ phase: 'pending' })
    } catch (e) {
      setState({ phase: 'error', message: friendlyPayError(e) })
    }
  }

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    if (!reference) return setState({ phase: 'failed' })
    check(true)
  }, [])

  const stuck = whatsappLink(`Hello, I paid for Alma Online but it is not unlocked. My name is ${profile?.username || ''}, my number is ${profile?.phoneNumber || ''}, payment reference ${reference}.`)

  return (
    <div className="max-w-[480px] mx-auto px-5 sm:px-7 py-14 text-center" data-testid="payment-done">
      {state.phase === 'checking' && (
        <>
          <h1 className="font-display text-xl font-semibold mb-2">Confirming your payment…</h1>
          <p className="text-sm text-graphite/60" data-testid="pay-checking">This takes a few seconds. Please don't close this page.</p>
        </>
      )}
      {state.phase === 'paid' && (
        <>
          <div className="text-4xl mb-3" aria-hidden="true">🎉</div>
          <h1 className="font-display text-2xl font-semibold mb-2" data-testid="pay-paid">You're unlocked</h1>
          <p className="text-sm text-graphite/65 mb-6">
            Every topic and test is open{state.planUntil ? ` until ${fmtDate(state.planUntil)}` : ''}. Thank you for supporting Alma Online.
          </p>
          <Link to="/" className="press inline-block bg-cobalt text-white px-6 py-3 rounded font-medium text-sm">Go to my dashboard</Link>
        </>
      )}
      {state.phase === 'pending' && (
        <>
          <h1 className="font-display text-xl font-semibold mb-2">Still waiting for the bank</h1>
          <p className="text-sm text-graphite/65 mb-5" data-testid="pay-pending">Your payment has not been confirmed yet. Bank transfers can take a few minutes. If you were charged, you won't be charged again: we'll unlock you as soon as it arrives.</p>
          <button onClick={() => check(false)} className="press bg-cobalt text-white px-6 py-3 rounded font-medium text-sm mb-4">Check again</button>
          <div><a href={stuck} target="_blank" rel="noopener noreferrer" className="text-cobalt font-medium text-sm">Message us on WhatsApp</a></div>
        </>
      )}
      {state.phase === 'failed' && (
        <>
          <h1 className="font-display text-xl font-semibold mb-2">We could not confirm a payment</h1>
          <p className="text-sm text-graphite/65 mb-5" data-testid="pay-failed">If you were not charged, you can try again. If money left your account, message us with your reference and we will sort it out.</p>
          <Link to="/unlock" className="press inline-block bg-cobalt text-white px-6 py-3 rounded font-medium text-sm mb-4">Try again</Link>
          <div><a href={stuck} target="_blank" rel="noopener noreferrer" className="text-cobalt font-medium text-sm">Message us on WhatsApp</a></div>
        </>
      )}
      {state.phase === 'error' && (
        <>
          <h1 className="font-display text-xl font-semibold mb-2">Could not check your payment</h1>
          <p className="text-sm text-graphite/65 mb-5" data-testid="pay-error">{state.message}</p>
          <button onClick={() => check(true)} className="press bg-cobalt text-white px-6 py-3 rounded font-medium text-sm mb-4">Check again</button>
          <div><a href={stuck} target="_blank" rel="noopener noreferrer" className="text-cobalt font-medium text-sm">Message us on WhatsApp</a></div>
        </>
      )}
    </div>
  )
}
