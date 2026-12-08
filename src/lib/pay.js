// Talks to the payment endpoint (api/pay.js). The server decides the price and checks every payment itself.
const seam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.pay) || null

async function call(action, extra) {
  const s = seam()
  if (s && s[action]) return s[action](extra)
  const { auth } = await import('./firebase.js')
  const me = auth.currentUser
  if (!me) throw Object.assign(new Error('Please log in again.'), { code: 'unauthenticated' })
  const token = await me.getIdToken()
  let res
  try {
    res = await fetch('/api/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, ...extra })
    })
  } catch {
    throw Object.assign(new Error('offline'), { code: 'unavailable' })
  }
  let body = null
  try {
    body = await res.json()
  } catch {
    /* not JSON: the payment endpoint is not on this site */
  }
  if (!res.ok) {
    const e = (body && body.error) || {}
    throw Object.assign(new Error(e.message || 'Request failed'), { code: e.code || (res.status === 404 ? 'not-deployed' : 'internal') })
  }
  return body
}

export const payQuote = () => call('quote')
export const payStart = () => call('start')
export const payVerify = (reference) => call('verify', { reference })

export function friendlyPayError(err) {
  const code = err && err.code ? String(err.code) : ''
  if (code === 'unavailable' || code === 'network-request-failed') return 'No internet connection, or the payment service is busy. Try again.'
  if (code === 'unauthenticated') return 'Please log in again.'
  if (code === 'not-configured' || code === 'not-deployed') return 'Online payment is not open yet. Message us on WhatsApp to pay by transfer.'
  if (err && err.message && ['invalid-argument', 'failed-precondition', 'not-found', 'permission-denied'].includes(code)) return err.message
  return 'Something went wrong. Please try again.'
}

export const formatNaira = (n) => `₦${Number(n).toLocaleString('en-NG')}`
export function describeDays(days) {
  if (days >= 330) return 'a full year'
  const months = Math.round(days / 30)
  return months >= 2 ? `about ${months} months` : `${days} days`
}
