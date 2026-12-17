import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyAdminError, requestToBePromoter } from '../lib/admin.js'

// Shown now and then to students who are not promoters: at most once a week, at most six times, never to admins,
// and never again once they have asked or chosen "don't show this again".
const KEY = 'fc_promo_invite' // { last: ms, count: n, stop: bool }
const WEEK = 7 * 24 * 3600 * 1000
const read = () => { try { return JSON.parse(window.localStorage.getItem(KEY)) || {} } catch { return {} } }
const write = (v) => { try { window.localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage unavailable */ } }

export default function PromoterInvite() {
  const { user, profile, isAdmin, promoter, appConfig } = useAuth()
  const [show, setShow] = useState(false)
  const [state, setState] = useState({ phase: 'ask', error: null }) // ask | sending | sent
  const btn = useRef(null)

  const joined = profile && Date.parse(profile.createdAt)
  const eligible = !!user && !!profile && !isAdmin && !promoter && Number.isFinite(joined) && Date.now() - joined > 24 * 3600 * 1000

  useEffect(() => {
    if (!eligible) return undefined
    const v = read()
    if (v.stop || (v.count || 0) >= 6 || (v.last && Date.now() - v.last < WEEK)) return undefined
    const t = setTimeout(() => setShow(true), 4000)
    return () => clearTimeout(t)
  }, [eligible])

  useEffect(() => {
    if (!show) return undefined
    const v = read()
    write({ ...v, last: Date.now(), count: (v.count || 0) + 1 })
    if (btn.current) btn.current.focus()
    const onKey = (e) => e.key === 'Escape' && setShow(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [show])

  if (!show) return null

  async function ask() {
    setState({ phase: 'sending', error: null })
    try {
      await requestToBePromoter()
      write({ ...read(), stop: true })
      setState({ phase: 'sent', error: null })
    } catch (e) {
      setState({ phase: 'ask', error: friendlyAdminError(e) })
    }
  }

  const perks = [
    `Earn ₦${Number(appConfig.promoterRate).toLocaleString('en-NG')} for every friend you refer, when they make their first payment`,
    'Your own referral code and sign-up link to share on WhatsApp',
    'See everyone you bring in, and when they pay, on your own page',
    'We pay you straight into your bank account',
    'Be the first to try new Alma Online features'
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/45" role="dialog" aria-modal="true" aria-labelledby="promo-title" data-testid="promoter-invite" onClick={(e) => e.target === e.currentTarget && setShow(false)}>
      <div className="w-full max-w-[440px] bg-white rounded-2xl p-6 shadow-xl">
        {state.phase !== 'sent' ? (
          <>
            <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Earn with Alma Online</div>
            <h2 id="promo-title" className="font-display text-xl font-semibold mb-3">Become a Alma Online promoter</h2>
            <ul className="space-y-2.5 text-sm mb-4">
              {perks.map((p) => (
                <li key={p} className="flex gap-2.5"><span className="text-mint mt-0.5" aria-hidden="true">✓</span><span>{p}</span></li>
              ))}
            </ul>
            <p className="text-xs text-graphite/55 mb-4">It is free to join. Tell us you are interested and we will message you here.</p>
            {state.error && <div className="text-rose text-sm mb-3" data-testid="invite-error">{state.error}</div>}
            <button ref={btn} onClick={ask} disabled={state.phase === 'sending'} className="press w-full bg-flame text-white py-3.5 rounded font-medium text-sm disabled:opacity-60" data-testid="invite-yes">
              {state.phase === 'sending' ? 'Sending…' : "Yes, I'm interested"}
            </button>
            <div className="flex justify-between mt-3 text-sm">
              <button onClick={() => setShow(false)} className="text-graphite/65 py-2 px-1" data-testid="invite-later">Maybe later</button>
              <button onClick={() => { write({ ...read(), stop: true }); setShow(false) }} className="text-graphite/45 py-2 px-1" data-testid="invite-never">Don't show this again</button>
            </div>
          </>
        ) : (
          <div className="text-center py-2" data-testid="invite-sent">
            <div className="text-3xl mb-2" aria-hidden="true">🎉</div>
            <h2 id="promo-title" className="font-display text-xl font-semibold mb-2">Request sent</h2>
            <p className="text-sm text-graphite/70 mb-5">We have your message. We will reply to you in your Messages, so check back soon.</p>
            <Link to="/messages" onClick={() => setShow(false)} className="press block bg-cobalt text-white py-3 rounded font-medium text-sm">Open Messages</Link>
            <button onClick={() => setShow(false)} className="text-sm text-graphite/60 mt-3 py-2">Close</button>
          </div>
        )}
      </div>
    </div>
  )
}
