import React, { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { adminMakePromoter, friendlyAdminError } from '../lib/admin.js'
import ChatView from '../components/ChatView.jsx'

const seam = () => (import.meta.env.VITE_E2E && window.__FC_TEST__ && window.__FC_TEST__.chat) || null

function useThreads() {
  const [state, setState] = useState({ list: [], failed: false })
  useEffect(() => {
    const s = seam()
    if (s) {
      setState({ list: s.threads || [], failed: false })
      return undefined
    }
    return onSnapshot(
      query(collection(db, 'threads'), orderBy('lastAt', 'desc'), limit(100)),
      (snap) => setState({ list: snap.docs.map((d) => ({ uid: d.id, ...d.data(), lastAt: d.data().lastAt && d.data().lastAt.toDate ? d.data().lastAt.toDate().toISOString() : d.data().lastAt || null })), failed: false }),
      () => setState({ list: [], failed: true })
    )
  }, [])
  return state
}

const ago = (iso) => {
  if (!iso) return ''
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  if (m < 1440) return `${Math.round(m / 60)}h`
  return `${Math.round(m / 1440)}d`
}

/** The admin's inbox: every student conversation, newest first. */
export default function AdminInbox() {
  const { user, isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const { list, failed } = useThreads()
  const to = params.get('to')
  const [target, setTarget] = useState(null) // { uid, name }
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { document.title = 'Inbox · Alma Online' }, [])

  // Opening /admin/inbox?to=<student> works even when you have never written to them before.
  useEffect(() => {
    if (!to) return setTarget(null)
    const known = list.find((t) => t.uid === to)
    if (known) return setTarget({ uid: to, name: known.studentName })
    let live = true
    const s = seam()
    if (s) return setTarget({ uid: to, name: 'Student' })
    getDoc(doc(db, 'users', to)).then((d) => live && setTarget({ uid: to, name: d.exists() ? d.data().username : 'Student' })).catch(() => live && setTarget({ uid: to, name: 'Student' }))
    return () => { live = false }
  }, [to, list.length]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/" replace />

  const open = list.find((t) => t.uid === to)

  async function makePromoter() {
    setBusy(true)
    setNote(null)
    try {
      const r = await adminMakePromoter(to)
      setNote({ ok: true, text: `${target ? target.name : 'They'} is now a promoter. Code: ${r.code}.` })
    } catch (e) {
      setNote({ ok: false, text: friendlyAdminError(e) })
    }
    setBusy(false)
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-7 py-8 sm:py-10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="font-mono text-xs tracking-wider text-flame uppercase mb-1 font-medium">Admin</div>
          <h1 className="font-display text-2xl font-semibold">Inbox</h1>
        </div>
        <Link to="/admin" className="text-cobalt text-sm font-medium py-2">← Back to admin</Link>
      </div>
      <div className="bg-white border border-line rounded-2xl overflow-hidden grid md:grid-cols-[320px_1fr] h-[min(640px,76dvh)]">
        <div className={`${to ? 'hidden md:block' : 'block'} border-r border-line overflow-y-auto`} data-testid="thread-list">
          {failed && <div className="p-4 text-sm text-rose">The inbox could not load. Publish the latest Firestore rules (see PROMOTER_SETUP.md).</div>}
          {!failed && list.length === 0 && <div className="p-4 text-sm text-graphite/60" data-testid="inbox-empty">No messages yet. Students write to you from the Messages page, and you can message anyone from their row in the admin list.</div>}
          {list.map((t) => (
            <button key={t.uid} onClick={() => setParams({ to: t.uid })} className={`w-full text-left px-4 py-3 border-b border-line/70 hover:bg-paper-2/60 ${t.uid === to ? 'bg-cobalt-pale' : ''}`} data-testid="thread-row">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm truncate flex-1">{t.studentName || 'Student'}</span>
                {t.unreadForAdmin && <span className="w-2.5 h-2.5 rounded-full bg-flame shrink-0" aria-label="unread" data-testid="thread-unread" />}
                <span className="text-[11px] text-graphite/45 shrink-0">{ago(t.lastAt)}</span>
              </div>
              <div className="text-xs text-graphite/60 truncate mt-0.5">{t.lastFrom === 'admin' ? 'You: ' : ''}{t.lastText}</div>
              {t.promoterRequest && <span className="inline-block mt-1 text-[10.5px] font-mono bg-flame-pale text-flame rounded px-1.5 py-0.5">PROMOTER REQUEST</span>}
            </button>
          ))}
        </div>
        <div className={`${to ? 'flex' : 'hidden md:flex'} flex-col min-h-0`}>
          {!to && <div className="m-auto text-sm text-graphite/50 p-6 text-center">Choose a conversation on the left.</div>}
          {to && (
            <>
              <div className="px-4 py-3 border-b border-line flex items-center gap-3">
                <button onClick={() => setParams({})} className="md:hidden text-cobalt text-sm font-medium py-1 pr-2">← All</button>
                <div className="font-medium text-sm flex-1 truncate">{target ? target.name : '…'}</div>
                {open && open.promoterRequest && (
                  <button disabled={busy} onClick={makePromoter} className="press bg-flame text-white text-xs font-medium px-3 py-2 rounded disabled:opacity-50" data-testid="inbox-make-promoter">
                    {busy ? 'Working…' : 'Make promoter'}
                  </button>
                )}
              </div>
              {note && <div className={`px-4 py-2 text-xs ${note.ok ? 'text-mint' : 'text-rose'}`} role="status">{note.text}</div>}
              <div className="flex-1 min-h-0">
                <ChatView key={to} threadUid={to} asAdmin theirName={target ? target.name : ''} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
