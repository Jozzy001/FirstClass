import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { effectiveLevel } from '../lib/campus.js'
import { CgpaCard } from '../components/CampusCards.jsx'

// Shown to a student whose level has no courses published yet. Only 100 level has courses so far.
export default function LevelSoon() {
  const { profile } = useAuth()
  const level = effectiveLevel(profile)
  return (
    <div className="max-w-[560px] mx-auto px-6 py-16" data-testid="level-soon">
      <div className="font-mono text-xs tracking-wider text-flame uppercase mb-3 font-medium">{level} level</div>
      <h1 className="font-display text-2xl font-semibold mb-3">Your {level} level courses are on the way</h1>
      <p className="text-graphite/70 text-sm mb-6">
        We are adding the courses level by level, and {level} level is not ready yet. Your account is saved, and we will tell you here and in your messages as soon as your courses open.
      </p>
      <CgpaCard />
      <div className="flex flex-wrap gap-3 mt-6">
        <Link to="/add-courses" className="press border border-line px-5 py-3 rounded font-medium text-sm" data-testid="browse-100">Browse the 100 level courses meanwhile</Link>
        <Link to="/messages" className="press border border-line px-5 py-3 rounded font-medium text-sm">Message us</Link>
      </div>
    </div>
  )
}
