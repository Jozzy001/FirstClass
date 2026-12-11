// Referral codes on the student side: remembering a code until it has been sent, and sending it.
import { applyReferralCode, friendlyAdminError } from './admin.js'

const PENDING = 'fc_pending_ref'
const LINK = 'fc_ref_link'
const NOTE = 'fc_ref_note'
const store = (fn) => { try { return fn(window.localStorage) } catch { return null } }
const session = (fn) => { try { return fn(window.sessionStorage) } catch { return null } }

/** Cleans what someone typed: capitals, no spaces or dashes. */
export const tidyCode = (raw) => String(raw || '').toUpperCase().replace(/[\s-]/g, '')
export const looksLikeCode = (raw) => /^[A-HJ-NP-Z2-9]{6}$/.test(tidyCode(raw))

/** A code that came in on a shared link (?ref=CODE). Kept so it survives going to another page first. */
export function rememberLinkCode(raw) {
  const c = tidyCode(raw)
  if (looksLikeCode(c)) store((s) => s.setItem(LINK, c))
}
export const linkCode = () => store((s) => s.getItem(LINK)) || ''
export const forgetLinkCode = () => store((s) => s.removeItem(LINK))

export const setPendingReferral = (code) => store((s) => s.setItem(PENDING, tidyCode(code)))

/** Leaves a one-time note for the dashboard ("You joined through Chidi"). */
export const leaveNote = (note) => session((s) => s.setItem(NOTE, JSON.stringify(note)))
export function takeNote() {
  const raw = session((s) => s.getItem(NOTE))
  if (!raw) return null
  session((s) => s.removeItem(NOTE))
  try { return JSON.parse(raw) } catch { return null }
}

/**
 * Sends a remembered code to the server. A real answer (accepted, or refused for a reason such as a wrong code)
 * clears it. A network problem keeps it so it can be tried again on the next login.
 */
export async function tryPendingReferral() {
  const code = store((s) => s.getItem(PENDING))
  if (!code) return null
  try {
    const r = await applyReferralCode(code)
    store((s) => s.removeItem(PENDING))
    forgetLinkCode()
    return { ok: true, name: r.name }
  } catch (e) {
    const c = e && e.code
    const temporary = !c || ['unavailable', 'internal', 'not-deployed', 'network-request-failed'].includes(c)
    if (!temporary) store((s) => s.removeItem(PENDING))
    return { ok: false, temporary, message: friendlyAdminError(e) }
  }
}
