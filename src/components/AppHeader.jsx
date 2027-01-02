import BrandMark from './BrandMark.jsx'
import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { PAYWALL_ON, previewingAsStudent } from '../data/plans.js'
import { isPaidProfile } from '../lib/admin.js'
import { isExam } from '../lib/stage.js'
import Avatar from './Avatar.jsx'

export default function AppHeader() {
  const { user, profile, isAdmin, promoter, unread, appConfig, logOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const link = ({ isActive }) =>
    `press whitespace-nowrap text-sm font-medium px-3 py-2.5 rounded ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:text-white'}`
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
  const exam = isExam(profile)

  return (
    <header className="no-print sticky top-0 z-30 bg-night/95 text-white backdrop-blur border-b border-white/10 [&_.text-flame]:text-zest" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-7 h-14 flex items-center justify-between">
        <Link to="/" className="font-display text-[19px] font-extrabold -tracking-wide py-2.5 pr-3">
          <BrandMark />
        </Link>

        {user ? (
          <>
            {/* Wide screens: links across the top */}
            <nav className="hidden sm:flex items-center gap-1" aria-label="Main">
              <NavLink to="/" end className={link}>Dashboard</NavLink>
              <NavLink to="/leaderboard" className={link} data-testid="nav-board">Leaderboard</NavLink>
              <NavLink to="/tools" className={link} data-testid="nav-tools">Tools</NavLink>
              {!exam && <NavLink to="/results" className={link}>Results</NavLink>}
              {promoter && <NavLink to="/promoter" className={link} data-testid="nav-promoter">Promoter</NavLink>}
              {!isAdmin && (
                <NavLink to="/messages" className={link} data-testid="nav-messages">
                  Messages{unread > 0 && <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-flame align-middle" aria-label="new message" data-testid="messages-dot" />}
                </NavLink>
              )}
              <NavLink to="/account" className={link} data-testid="nav-account"><span className="inline-flex items-center gap-2"><Avatar profile={profile} size={26} />Account</span></NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={link} data-testid="admin-link">
                  Admin{unread > 0 && <span className="ml-1.5 bg-flame text-white text-[10px] font-mono rounded-full px-1.5 py-0.5 align-middle" aria-label={`${unread} unread`}>{unread}</span>}
                </NavLink>
              )}
              <button onClick={handleLogOut} className="press whitespace-nowrap text-sm font-medium px-3 py-2.5 text-white/70 hover:text-white">Log out</button>
            </nav>

            {/* Phones: one menu button */}
            <div className="sm:hidden relative flex items-center gap-1" ref={box}>
              <Link to="/account" aria-label="Your account" className="press"><Avatar profile={profile} size={32} /></Link>
              <button
                onClick={() => setOpen((o) => !o)}
                className="press w-11 h-11 -mr-2 flex items-center justify-center rounded-full"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls="mobile-menu"
                data-testid="menu-button"
              >
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {open ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 6h16M3 11h16M3 16h16" />}
                </svg>
                {unread > 0 && !open && <span className="absolute top-2 right-1.5 w-2.5 h-2.5 rounded-full bg-flame border-2 border-night" data-testid="menu-dot" />}
              </button>
              {open && (
                <nav id="mobile-menu" aria-label="Main" className="absolute right-0 top-full mt-1 w-56 bg-white text-graphite border border-line rounded-2xl shadow-pop overflow-hidden py-1" data-testid="mobile-menu">
                  <NavLink to="/" end className={row}>Dashboard</NavLink>
                  <NavLink to="/leaderboard" className={row} data-testid="menu-board">Leaderboard</NavLink>
                  <NavLink to="/tools" className={row} data-testid="menu-tools">Study tools</NavLink>
                  {!exam && <NavLink to="/results" className={row}>Results</NavLink>}
                  <NavLink to="/achievements" className={row}>Badges and rank</NavLink>
                  {promoter && <NavLink to="/promoter" className={row} data-testid="menu-promoter">Promoter</NavLink>}
                  {!isAdmin && (
                    <NavLink to="/messages" className={row} data-testid="menu-messages">
                      Messages{unread > 0 && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-flame align-middle" aria-label="new message" />}
                    </NavLink>
                  )}
                  <NavLink to="/account" className={row} data-testid="menu-account">Account</NavLink>
                  {PAYWALL_ON && !appConfig.freeMode && (!isAdmin || previewingAsStudent()) && (
                    <NavLink to="/unlock" className={row} data-testid="menu-unlock">{paid ? 'My plan' : 'Unlock everything'}</NavLink>
                  )}
                  {isAdmin && (
                    <NavLink to="/admin" className={row} data-testid="admin-link-mobile">
                      Admin{unread > 0 && <span className="ml-2 bg-flame text-white text-[10px] font-mono rounded-full px-1.5 py-0.5 align-middle">{unread}</span>}
                    </NavLink>
                  )}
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
            <Link to="/signup" className="press ml-1 bg-zest !text-night text-[13px] sm:text-sm font-extrabold px-4 py-2.5 rounded-full !shadow-none !bg-none">
              Start free
            </Link>
          </nav>
        )}
      </div>
    </header>
  )
}
