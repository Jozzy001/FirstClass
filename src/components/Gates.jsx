import React from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse } from '../data/courseData.js'
import { hasFullAccess, topicLocked } from '../data/plans.js'

/** Wraps a topic page (lesson or practice): closed topics send the student to the Unlock page. */
export function TopicGate({ children }) {
  const { code, topicId } = useParams()
  const { profile, isAdmin } = useAuth()
  const topic = getCourse(code)?.topics.find((t) => t.id === topicId)
  if (topicLocked(topic, profile, isAdmin)) return <Navigate to={`/unlock?course=${encodeURIComponent(code)}`} replace />
  return children
}

/** Wraps the timed course test: it needs the paid plan. */
export function TestGate({ children }) {
  const { code } = useParams()
  const { profile, isAdmin } = useAuth()
  if (!hasFullAccess(profile, isAdmin)) return <Navigate to={`/unlock?course=${encodeURIComponent(code)}&why=test`} replace />
  return children
}
