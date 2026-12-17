import React, { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import ChatView from '../components/ChatView.jsx'

// A student's conversation with the Alma Online team.
export default function Messages() {
  const { user, isAdmin } = useAuth()
  useEffect(() => { document.title = 'Messages · Alma Online' }, [])
  if (!user) return <Navigate to="/login" replace />
  if (isAdmin) return <Navigate to="/admin/inbox" replace />
  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-7 py-8 sm:py-12">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-2 font-medium">Messages</div>
      <h1 className="font-display text-2xl font-semibold mb-1">Talk to the Alma Online team</h1>
      <p className="text-sm text-graphite/60 mb-5">Ask a question or tell us about a problem. Our replies appear here, so check back. For anything urgent, WhatsApp is still fastest.</p>
      <div className="bg-white border border-line rounded-2xl overflow-hidden h-[min(560px,70dvh)]">
        <ChatView threadUid={user.uid} asAdmin={false} />
      </div>
    </div>
  )
}
