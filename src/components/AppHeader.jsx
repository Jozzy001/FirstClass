import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { PAYWALL_ON, previewingAsStudent } from '../data/plans.js'
import { isPaidProfile } from '../lib/admin.js'

export default function AppHeader() {
  const { user, profile, isAdmin, logOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const link = ({ isActive }) =>
    `press whitespace-nowrap text-sm font-medium px-3 py-2.5 rounded ${isActive ? 'bg-paper-2 text-graphite' : 'text-graphite/60 hover:text-graphite'}`
  const row = ({ isActive }) =>
    `press block w-full text-left px-4 py-3.5 text-[15px] font-medium ${isActive ? 'bg-paper-2 text-graphite' : 'text-graphite/80'}`

  // The menu closes when you go to another page, press Escape, or tap outside it.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  async function handleLogOut() {
    setOpen(false)
    await logOut()
    navigate('/')
  }

  const paid = isPaidProfile(profile)

  return (
    <header className="no-print sticky top-0 z-30 bg-paper/95 backdrop-blur border-b border-line" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-7 h-14 flex items-center justify-between">
        <Link to="/" className="font-display text-[17px] font-semibold -tracking-wide py-2.5 pr-3">
          First<span className="text-flame">Class</span>
        </Link>

        {user ? (
          <>
            {/* Wide screens: links across the top */}
            <nav className="hidden sm:flex items-center gap-1" aria-label="Main">
              <NavLink to="/" end className={link}>Dashboard</NavLink>
              <NavLink to="/results" className={link}>Results</NavLink>
              <NavLink to="/account" className={link} data-testid="nav-account">Account</NavLink>
              {isAdmin && <NavLink to="/admin" className={link} data-testid="admin-link">Admin</NavLink>}
              <button onClick={handleLogOut} className="press whitespace-nowrap text-sm font-medium px-3 py-2.5 text-graphite/60 hover:text-graphite">Log out</button>
            </nav>

            {/* Phones: one menu button */}
            <div className="sm:hidden relative" ref={box}>
              <button
                onClick={() => setOpen((o) => !o)}
                className="press w-11 h-11 -mr-2 flex items-center justify-center rounded"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls="mobile-menu"
                data-testid="menu-button"
              >
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {open ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 6h16M3 11h16M3 16h16" />}
                </svg>
              </button>
              {open && (
                <nav id="mobile-menu" aria-label="Main" className="absolute right-0 top-full mt-1 w-56 bg-white border border-line rounded-xl shadow-lg overflow-hidden py-1" data-testid="mobile-menu">
                  <NavLink to="/" end className={row}>Dashboard</NavLink>
                  <NavLink to="/results" className={row}>Results</NavLink>
                  <NavLink to="/achievements" className={row}>Badges and rank</NavLink>
                  <NavLink to="/account" className={row} data-testid="menu-account">Account</NavLink>
                  {PAYWALL_ON && (!isAdmin || previewingAsStudent()) && (
                    <NavLink to="/unlock" className={row} data-testid="menu-unlock">{paid ? 'My plan' : 'Unlock everything'}</NavLink>
                  )}
                  {isAdmin && <NavLink to="/admin" className={row} data-testid="admin-link-mobile">Admin</NavLink>}
                  <div className="border-t border-line mt-1">
                    <button onClick={handleLogOut} className="press block w-full text-left px-4 py-3.5 text-[15px] font-medium text-graphite/80" data-testid="menu-logout">Log out</button>
                  </div>
                </nav>
              )}
            </div>
          </>
        ) : (
          <nav className="flex items-center gap-1">
            <NavLink to="/login" className={link}>Log in</NavLink>
            <Link to="/signup" className="press ml-1 bg-cobalt text-white text-[13px] sm:text-sm font-medium px-3 sm:px-3.5 py-2.5 rounded">
              Start free
            </Link>
          </nav>
        )}
      </div>
    </header>
  )
}
