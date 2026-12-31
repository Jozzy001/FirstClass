import { doc, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'

// Where each stage of the journey lives: JAMB, then Post-UTME, then 100 level at university.
export const TRACK_HOME = { jamb: '/jamb', postutme: '/postutme', university: '/' }

/** Saves the student's stage. Returns true when it was saved. Nothing changes if it fails. */
export async function saveTrack(user, track) {
  if (!user) return false
  try {
    await setDoc(doc(db, 'users', user.uid), { track }, { merge: true })
    return true
  } catch {
    return false
  }
}
