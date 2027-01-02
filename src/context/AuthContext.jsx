import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth'
import { migrateCourses } from '../data/legacyCodes.js'
import { collection, doc, setDoc, getDoc, onSnapshot, query, where } from 'firebase/firestore'
import { auth, db } from '../lib/firebase.js'
import { setStoreUser } from '../lib/store.js'
import { startAutoSync, stopAutoSync, syncDown } from '../lib/sync.js'
import { pushBoard, setBoardUser } from '../lib/board.js'
import { checkIsAdmin, claimAdminIfListed } from '../lib/admin.js'
import { getAppConfig, startAppConfig } from '../lib/appConfig.js'
import { tryPendingReferral } from '../lib/referral.js'
import { isValidPhone, logInWithCandidates, normalizePhone, phoneToEmail } from '../lib/phone.js'

const AuthContext = createContext(null)

// Students log in with a WhatsApp/phone number + a chosen password.
// Internally the number (always in its standard form, see lib/phone.js) is turned into a
// made-up email so we can use Firebase's normal email/password auth without SMS/OTP costs.
// Username and real email are stored as profile info only. They are NOT login credentials.

// undefined = still loading the saved profile, null = this account has no profile yet.
async function fetchProfile(uid) {
  if (import.meta.env.VITE_E2E && window.__FC_TEST__) {
    if (window.__FC_TEST__.fetchProfile) return window.__FC_TEST__.fetchProfile(uid)
    if ('profile' in window.__FC_TEST__) {
      const p = window.__FC_TEST__.profile
      return p && Array.isArray(p.courses) ? { ...p, courses: migrateCourses(p.courses) } : p
    }
  }
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  const data = snap.data()
  // A course renamed after the student added it (ENS211 is now GET101): fix their saved list once.
  const courses = migrateCourses(data.courses)
  if (courses !== data.courses) {
    try {
      await setDoc(doc(db, 'users', uid), { courses }, { merge: true })
    } catch {
      /* best effort: the corrected list is still used below, and is saved on the next successful load */
    }
    return { ...data, courses }
  }
  return data
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [appConfig, setAppConfig] = useState(getAppConfig)
  const [configError, setConfigError] = useState(false)
  const [promoter, setPromoter] = useState(null) // the promoter record, or null if this person is not an active promoter
  const [unread, setUnread] = useState(0) // unread messages: a student's own, or the admin's whole inbox
  const signingUp = useRef(false) // sign-up writes the profile itself, so the listener must not race it

  const handleAuthChange = useCallback(async (firebaseUser) => {
    stopAutoSync()
    setStoreUser(firebaseUser ? firebaseUser.uid : null)
    setProfileError(false)
    setIsAdmin(false)
    if (!firebaseUser) {
      setUser(null)
      setProfile(null)
      setLoading(false)
      return
    }
    // Hold the app on the loading screen until the saved profile has arrived, so a returning
    // student is never mistaken for a new one and sent back through faculty and course set-up.
    setLoading(true)
    setUser(firebaseUser)
    if (signingUp.current) {
      startAutoSync(firebaseUser.uid)
      setLoading(false)
      return
    }
    setProfile(undefined)
    try {
      setProfile(await fetchProfile(firebaseUser.uid))
      // Bring in results saved from other devices before the dashboard first draws.
      await syncDown(firebaseUser.uid)
      startAutoSync(firebaseUser.uid)
      const already = await checkIsAdmin(firebaseUser.uid)
      setIsAdmin(already)
      if (!already) {
        // In the background: if this account's number is on the server's admin list, make it an admin.
        claimAdminIfListed(firebaseUser.uid).then((granted) => {
          if (granted) setIsAdmin(true)
        })
      }
    } catch {
      setProfile(null)
      setProfileError(true) // offline or a rules problem: show a retry screen, never new-student set-up
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // Test-only seam: only exists in builds made with VITE_E2E=1, never in production.
    if (import.meta.env.VITE_E2E && window.__FC_TEST__) {
      if (window.__FC_TEST__.uid) handleAuthChange({ uid: window.__FC_TEST__.uid })
      else setLoading(false)
      window.__fcEmit = handleAuthChange
      return undefined
    }
    return onAuthStateChanged(auth, handleAuthChange)
  }, [handleAuthChange])

  // Live app settings (free mode, exam date). Listens while someone is signed in.
  const uid = user ? user.uid : null
  useEffect(() => {
    if (!uid) return undefined
    setConfigError(false)
    return startAppConfig(
      (c) => {
        setAppConfig(c)
        setConfigError(false)
      },
      () => setConfigError(true) // rules not published yet, or offline: keep the last known settings
    )
  }, [uid])

  // Live promoter status and unread-message count. Quietly does nothing if the rules are not published yet.
  useEffect(() => {
    if (!uid) {
      setPromoter(null)
      setUnread(0)
      return undefined
    }
    if (import.meta.env.VITE_E2E && window.__FC_TEST__) {
      setPromoter(window.__FC_TEST__.promoter || null)
      setUnread(window.__FC_TEST__.unread || 0)
      return undefined
    }
    const stops = [
      onSnapshot(doc(db, 'promoters', uid), (s) => setPromoter(s.exists() && s.data().active ? s.data() : null), () => setPromoter(null))
    ]
    if (isAdmin) {
      stops.push(onSnapshot(query(collection(db, 'threads'), where('unreadForAdmin', '==', true)), (s) => setUnread(s.size), () => setUnread(0)))
    } else {
      stops.push(onSnapshot(doc(db, 'threads', uid), (s) => setUnread(s.exists() && s.data().unreadForStudent ? 1 : 0), () => setUnread(0)))
    }
    return () => stops.forEach((stop) => stop())
  }, [uid, isAdmin])

  // The leaderboard needs to know who is signed in (username, picture, which board) to keep their entry fresh.
  useEffect(() => {
    setBoardUser(uid, profile || null)
    if (uid && profile) pushBoard()
  }, [uid, profile]) // eslint-disable-line react-hooks/exhaustive-deps

  // A referral code typed at sign-up that could not be sent (for example, no signal) is retried quietly after login.
  useEffect(() => {
    if (uid && profile) tryPendingReferral()
  }, [uid, !!profile]) // eslint-disable-line react-hooks/exhaustive-deps

  async function signUp({ phoneNumber, password, username, email, faculty }) {
    if (!isValidPhone(phoneNumber)) {
      throw Object.assign(new Error('bad phone'), { code: 'auth/invalid-phone' })
    }
    const loginEmail = phoneToEmail(phoneNumber)
    const profileDoc = {
      phoneNumber: normalizePhone(phoneNumber),
      username,
      email: email || null,
      faculty: faculty || null,
      courses: [],           // array of course codes the student has added
      streak: 0,
      lastActiveDate: null,
      createdAt: new Date().toISOString()
    }
    signingUp.current = true
    try {
      const cred = await createUserWithEmailAndPassword(auth, loginEmail, password)
      await setDoc(doc(db, 'users', cred.user.uid), profileDoc)
      setProfile(profileDoc)
      return cred.user
    } finally {
      signingUp.current = false
    }
  }

  async function logIn({ phoneNumber, password }) {
    // Also tries the older ways a number may have been typed at sign-up, so no existing account is locked out.
    return logInWithCandidates(phoneNumber, password, (email, pw) => signInWithEmailAndPassword(auth, email, pw))
  }

  function logOut() {
    return signOut(auth)
  }

  async function refreshProfile() {
    if (!user) return
    try {
      setProfile(await fetchProfile(user.uid))
      setProfileError(false)
    } catch {
      setProfileError(true)
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, profileError, loading, isAdmin, appConfig, configError, promoter, unread, signUp, logIn, logOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
