import React, { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { PROMOTER_LINK, balanceOf, friendlyAdminError, loadMyPromoterData, saveBankDetails } from '../lib/admin.js'

const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false)
  return (
    <button
      onClick={() => {
        try { navigator.clipboard.writeText(text) } catch { /* copy not available */ }
        setDone(true)
        setTimeout(() => setDone(false), 1800)
      }}
      className="press text-cobalt font-medium text-sm px-3 py-2 rounded border border-line bg-white"
    >
      {done ? 'Copied ✓' : label}
    </button>
  )
}

function BankForm({ initial, onSaved }) {
  const [f, setF] = useState({ bankName: initial?.bankName || '', accountNumber: initial?.accountNumber || '', accountName: initial?.accountName || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await saveBankDetails(f)
      onSaved()
    } catch (err) {
      setError(friendlyAdminError(err))
    }
    setBusy(false)
  }
  const input = 'mt-1 w-full border border-line rounded px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-cobalt'
  return (
    <form onSubmit={submit} className="space-y-3" data-testid="bank-form">
      <label className="block text-[13px] font-medium text-graphite/80">Bank name<input value={f.bankName} onChange={set('bankName')} className={input} placeholder="e.g. GTBank, Opay, Kuda" required /></label>
      <label className="block text-[13px] font-medium text-graphite/80">Account number<input value={f.accountNumber} onChange={(e) => setF((x) => ({ ...x, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))} inputMode="numeric" className={input} placeholder="10 digits" required /></label>
      <label className="block text-[13px] font-medium text-graphite/80">Name on the account<input value={f.accountName} onChange={set('accountName')} className={input} placeholder="Exactly as the bank has it" required /></label>
      {error && <div className="text-rose text-sm">{error}</div>}
      <button disabled={busy} className="press bg-cobalt text-white text-sm font-medium px-5 py-3 rounded disabled:opacity-60" data-testid="bank-save">{busy ? 'Saving…' : 'Save bank details'}</button>
    </form>
  )
}

/** The promoter's page: their code and link, who signed up, who has paid, and what they are owed. */
export default function Promoter() {
  const { user, promoter } = useAuth()
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [editBank, setEditBank] = useState(false)
  const [savedNote, setSavedNote] = useState(false)

  useEffect(() => { document.title = 'Promoter · Alma Online' }, [])
  useEffect(() => {
    if (!user || !promoter) return
    loadMyPromoterData(user.uid).then(setData).catch(() => setFailed(true))
  }, [user && user.uid, !!promoter]) // eslint-disable-line react-hooks/exhaustive-deps

  const bal = useMemo(() => (data ? balanceOf(data.referrals, data.payouts) : null), [data])
  if (!user) return <Navigate to="/login" replace />
  if (!promoter) {
    return (
      <div className="max-w-[520px] mx-auto px-5 py-16 text-center">
        <h1 className="font-display text-xl font-semibold mb-2">This page is for promoters</h1>
        <p className="text-sm text-graphite/65 mb-5">Want to earn by sharing Alma Online? Ask us from the Messages page.</p>
        <Link to="/messages" className="text-cobalt font-medium">Go to Messages</Link>
      </div>
    )
  }

  const link = PROMOTER_LINK(promoter.code)
  const share = `Join me on Alma Online, the study app for 100L students. Learn, practise and test yourself, and the first topic of every course is free. Use my code ${promoter.code} or sign up with this link: ${link}`
  const bank = promoter.bank
  const referrals = data ? [...data.referrals].sort((a, b) => String(b.joinedAt).localeCompare(String(a.joinedAt))) : []
  const payouts = data ? [...data.payouts].sort((a, b) => String(b.at).localeCompare(String(a.at))) : []

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-7 py-8 sm:py-12">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Promoter</div>
      <h1 className="font-display text-2xl sm:text-3xl font-semibold mb-1">Your promoter page</h1>
      <p className="text-sm text-graphite/60 mb-6">You earn on every friend's first payment, and you are the first to try new features. Share your code or link and watch it add up here.</p>

      {(!bank || editBank) && (
        <section className={`rounded-2xl border-2 p-5 mb-6 ${bank ? 'border-line bg-white' : 'border-flame bg-flame-pale'}`} data-testid="bank-card">
          <h2 className="font-display text-base font-semibold mb-1">{bank ? 'Change your bank details' : 'Add your bank details so we can pay you'}</h2>
          <p className="text-sm text-graphite/70 mb-4">{bank ? 'Only you and the Alma Online team can see these.' : 'We cannot send your earnings until we have these. Only you and the Alma Online team can see them.'}</p>
          <BankForm initial={bank} onSaved={() => { setEditBank(false); setSavedNote(true) }} />
          {bank && <button onClick={() => setEditBank(false)} className="text-sm text-graphite/60 mt-3 py-2">Cancel</button>}
        </section>
      )}
      {savedNote && !editBank && <div className="text-sm text-mint font-medium mb-4" role="status" data-testid="bank-saved">Bank details saved.</div>}

      <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6" data-testid="share-card">
        <div className="text-xs text-graphite/55 mb-1">Your referral code</div>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="font-mono text-3xl font-bold tracking-[0.18em] text-cobalt-deep select-all" data-testid="promoter-code">{promoter.code}</span>
          <CopyButton text={promoter.code} label="Copy code" />
        </div>
        <div className="text-xs text-graphite/55 mb-1">Your sign-up link (the code fills in by itself)</div>
        <div className="text-sm font-mono bg-paper-2 rounded px-3 py-2 mb-3 [overflow-wrap:anywhere] select-all" data-testid="promoter-link">{link}</div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={link} label="Copy link" />
          <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="press bg-mint text-white text-sm font-medium px-4 py-2 rounded" data-testid="promoter-share">
            Share on WhatsApp
          </a>
        </div>
      </section>

      {failed && <div className="text-sm text-rose mb-4">Your numbers could not load. Check your connection and refresh.</div>}
      {!data && !failed && <div className="text-sm text-graphite/60 mb-4">Loading your numbers…</div>}

      {bal && (
        <>
          <section className="grid grid-cols-2 gap-3 mb-3" data-testid="promoter-stats">
            <div className="bg-flame-pale border border-flame/30 rounded-xl p-4 col-span-2">
              <div className="text-xs text-graphite/65">Your balance: outstanding payments</div>
              <div className="font-display text-4xl font-bold text-flame" data-testid="promoter-balance">{naira(bal.outstanding)}</div>
              <div className="text-xs text-graphite/60 mt-1">What we owe you right now. It goes down when we pay you.</div>
            </div>
            <Stat label="Friends signed up" value={bal.signedUp} id="signed" />
            <Stat label="Friends who have paid" value={bal.paid} id="paid" />
            <Stat label="Earned in total" value={naira(bal.earned)} id="earned" />
            <Stat label="Paid out to you" value={naira(bal.paidOut)} id="paidout" />
          </section>
          {bank && !editBank && (
            <div className="text-xs text-graphite/55 mb-6">Paying to {bank.bankName} · {String(bank.accountNumber).replace(/^(\d{2})\d{4}(\d{4})$/, '$1••••$2')} · {bank.accountName}. <button onClick={() => { setEditBank(true); setSavedNote(false) }} className="text-cobalt font-medium py-1">Change</button></div>
          )}

          <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6" data-testid="referral-list">
            <h2 className="font-display text-base font-semibold mb-1">Everyone you brought in</h2>
            <p className="text-xs text-graphite/55 mb-3">You earn when a friend makes their first payment. Phone numbers stay private.</p>
            {referrals.length === 0 ? (
              <p className="text-sm text-graphite/60" data-testid="referrals-empty">Nobody yet. Share your link to get started.</p>
            ) : (
              <ul className="text-sm divide-y divide-line">
                {referrals.map((r) => (
                  <li key={r.studentUid} className="py-2.5 flex justify-between gap-3" data-testid="referral-row">
                    <span className="min-w-0"><span className="font-medium">{r.studentName}</span><span className="block text-xs text-graphite/50">Joined {fmt(r.joinedAt)}</span></span>
                    <span className={`text-right shrink-0 ${r.paid ? 'text-mint font-medium' : 'text-graphite/55'}`}>{r.paid ? `Paid ✓ · you earned ${naira(r.commission)}` : 'Not paid yet'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {payouts.length > 0 && (
            <section className="bg-white border border-line rounded-2xl p-5 sm:p-6 mb-6" data-testid="payout-list">
              <h2 className="font-display text-base font-semibold mb-3">Payments we have sent you</h2>
              <ul className="text-sm divide-y divide-line">
                {payouts.map((p) => (
                  <li key={p.id} className="py-2.5 flex justify-between"><span>{naira(p.amount)}{p.note ? <span className="text-graphite/50"> · {p.note}</span> : null}</span><span className="text-xs text-graphite/55">{fmt(p.at)}</span></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <p className="text-sm text-graphite/60">Questions about your earnings? <Link to="/messages" className="text-cobalt font-medium">Message us</Link>.</p>
    </div>
  )
}

function Stat({ label, value, id }) {
  return (
    <div className="bg-white border border-line rounded-xl p-4" data-testid={`pstat-${id}`}>
      <div className="font-display text-2xl font-bold">{value}</div>
      <div className="text-xs text-graphite/60 mt-0.5">{label}</div>
    </div>
  )
}
