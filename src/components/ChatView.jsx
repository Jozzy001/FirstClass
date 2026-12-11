import React, { useEffect, useRef, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { friendlyAdminError, markChatRead, sendChatMessage } from '../lib/admin.js'

const MAX = 1000

const seam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.chat) || null

function useMessages(threadUid) {
  const [state, setState] = useState({ list: [], loading: true, failed: false })
  useEffect(() => {
    const s = seam()
    if (s) {
      setState({ list: s.messages || [], loading: false, failed: false })
      return undefined
    }
    setState({ list: [], loading: true, failed: false })
    return onSnapshot(
      query(collection(db, 'threads', threadUid, 'messages'), orderBy('at', 'asc'), limit(300)),
      (snap) =>
        setState({
          list: snap.docs.map((d) => {
            const x = d.data()
            return { id: d.id, from: x.from, text: x.text, kind: x.kind || null, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : null }
          }),
          loading: false,
          failed: false
        }),
      () => setState({ list: [], loading: false, failed: true })
    )
  }, [threadUid])
  return state
}

const timeOf = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  return sameDay ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/**
 * One conversation between the admin and a student.
 * `asAdmin`: the admin is reading it (and replies go to `threadUid`). Otherwise the student is reading their own.
 */
export default function ChatView({ threadUid, asAdmin, theirName }) {
  const { list, loading, failed } = useMessages(threadUid)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const end = useRef(null)
  const lastSeen = useRef(null)

  // Keep the newest message in view, and mark the conversation as read once the other side's message is on screen.
  useEffect(() => {
    if (end.current && end.current.scrollIntoView) end.current.scrollIntoView({ block: 'end' })
    const last = list[list.length - 1]
    if (!last || lastSeen.current === last.id) return
    lastSeen.current = last.id
    if (last.from === (asAdmin ? 'student' : 'admin') && !seam()) markChatRead(asAdmin ? threadUid : undefined).catch(() => {})
  }, [list, asAdmin, threadUid])

  async function send(e) {
    e.preventDefault()
    const t = text.trim()
    if (!t || busy) return
    setBusy(true)
    setError(null)
    try {
      await sendChatMessage(t, asAdmin ? threadUid : undefined)
      setText('')
    } catch (err) {
      setError(friendlyAdminError(err))
    }
    setBusy(false)
  }

  const mineSide = asAdmin ? 'admin' : 'student'

  return (
    <div className="flex flex-col h-full min-h-0" data-testid="chat">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 bg-paper-2/40" aria-live="polite">
        {loading && <div className="text-sm text-graphite/55 text-center py-8">Loading messages…</div>}
        {failed && <div className="text-sm text-rose text-center py-8" data-testid="chat-failed">Messages could not load. If you are the admin, publish the latest Firestore rules (see PROMOTER_SETUP.md).</div>}
        {!loading && !failed && list.length === 0 && (
          <div className="text-sm text-graphite/55 text-center py-8" data-testid="chat-empty">
            {asAdmin ? `No messages with ${theirName || 'this student'} yet. Write the first one below.` : 'No messages yet. Write to us below and we will reply here.'}
          </div>
        )}
        {list.map((m) => {
          const mine = m.from === mineSide
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`} data-testid="chat-msg">
              <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-snug ${mine ? 'bg-cobalt text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md'}`}>
                {m.kind === 'promoter-request' && <div className={`text-[11px] font-mono font-medium mb-1 ${mine ? 'text-white/80' : 'text-flame'}`}>PROMOTER REQUEST</div>}
                <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</div>
                <div className={`text-[10.5px] mt-1 ${mine ? 'text-white/65' : 'text-graphite/45'}`}>{timeOf(m.at)}</div>
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="border-t border-line bg-white p-3">
        {error && <div className="text-rose text-xs mb-2" data-testid="chat-error">{error}</div>}
        <div className="flex gap-2 items-end">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX))}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && window.matchMedia('(min-width: 640px)').matches) send(e) }}
            rows={2}
            placeholder={asAdmin ? `Message ${theirName || 'student'}…` : 'Write your message…'}
            className="flex-1 border border-line rounded-lg px-3 py-2.5 text-sm resize-none focus:outline-none focus:border-cobalt"
            aria-label="Your message"
            data-testid="chat-input"
          />
          <button type="submit" disabled={busy || !text.trim()} className="press bg-cobalt text-white text-sm font-medium px-5 py-3 rounded-lg disabled:opacity-50" data-testid="chat-send">
            {busy ? 'Sending…' : 'Send'}
          </button>
        </div>
        <div className="text-[11px] text-graphite/45 mt-1.5 text-right">{text.length}/{MAX}</div>
      </form>
    </div>
  )
}
