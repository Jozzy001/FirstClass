import Splash from './components/Splash.jsx'
import BrandMark from './components/BrandMark.jsx'
import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import { useAuth } from './context/AuthContext.jsx'
import SignUp from './pages/SignUp.jsx'
import PickFaculty from './pages/PickFaculty.jsx'
import AddCourses from './pages/AddCourses.jsx'
import PickProgramme from './pages/PickProgramme.jsx'
import PickDepartment from './pages/PickDepartment.jsx'
import PickLevel from './pages/PickLevel.jsx'
import PickPace from './pages/PickPace.jsx'
import LevelSoon from './pages/LevelSoon.jsx'
import Promotion from './pages/Promotion.jsx'
import Tools from './pages/Tools.jsx'
import Calculator from './pages/Calculator.jsx'
import Converter from './pages/Converter.jsx'
import Solver from './pages/Solver.jsx'
import PeriodicTable from './pages/PeriodicTable.jsx'
import Constants from './pages/Constants.jsx'
import Flashcards from './pages/Flashcards.jsx'
import GpaPlanner from './pages/GpaPlanner.jsx'
import Timetable from './pages/Timetable.jsx'
import Challenge from './pages/Challenge.jsx'
import { effectiveLevel } from './lib/campus.js'
import { homeFor, isExam } from './lib/stage.js'
import Leaderboard from './pages/Leaderboard.jsx'
import MockHub from './pages/MockHub.jsx'
import PicturePrompt from './components/PicturePrompt.jsx'
import { programmesFor } from './data/programmes.js'
import CourseTopics from './pages/CourseTopics.jsx'
import Reader from './pages/Reader.jsx'
import Practice from './pages/Practice.jsx'
import Test from './pages/Test.jsx'
import Results from './pages/Results.jsx'
import Account from './pages/Account.jsx'
import DailyChallenge from './pages/DailyChallenge.jsx'
import Achievements from './pages/Achievements.jsx'
import Unlock from './pages/Unlock.jsx'
import PaymentDone from './pages/PaymentDone.jsx'
import Messages from './pages/Messages.jsx'
import Promoter from './pages/Promoter.jsx'
import PickTrack from './pages/PickTrack.jsx'
import JambMock from './pages/JambMock.jsx'
import JambSubject from './pages/JambSubject.jsx'
import Jamb from './pages/Jamb.jsx'
import PostUtme from './pages/PostUtme.jsx'
import PostUtmeDrill from './pages/PostUtmeDrill.jsx'
import PostUtmeProgress from './pages/PostUtmeProgress.jsx'
import CbtMode from './pages/CbtMode.jsx'
import JambPast from './pages/JambPast.jsx'
import JambPastYear from './pages/JambPastYear.jsx'
import PostUtmeFresh from './pages/PostUtmeFresh.jsx'
import { previewingAsStudent } from './data/plans.js'
import { TopicGate, TestGate, ExamGate } from './components/Gates.jsx'
import AppHeader from './components/AppHeader.jsx'
import UpdatePrompt from './components/UpdatePrompt.jsx'

// Admin code is only downloaded when an admin opens the page, so students never carry it.
const Admin = lazy(() => import('./pages/Admin.jsx'))
const AdminInbox = lazy(() => import('./pages/AdminInbox.jsx'))

// Everything except the landing, sign-up and log-in pages needs a signed-in student.
function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

// JAMB and Post-UTME candidates see the exam side only; university students see their courses only.
//   group="exam"  -> only for exam candidates;   group="uni" -> only for university students.
function OnlyFor({ group, children }) {
  const { profile } = useAuth()
  if (profile === undefined) return <Splash />
  const exam = isExam(profile)
  if (group === 'exam' && !exam) return <Navigate to="/" replace />
  if (group === 'uni' && exam) return <Navigate to={homeFor(profile)} replace />
  return children
}

// After an admin sets a temporary password, the student is asked to choose their own.
function PasswordBanner() {
  const { profile } = useAuth()
  const { pathname } = useLocation()
  if (!profile?.mustChangePassword || pathname === '/account') return null
  return (
    <div className="bg-flame-pale border-b border-flame/20 px-4 py-2.5 text-center text-[13.5px]" data-testid="password-banner">
      You are using a temporary password.{' '}
      <Link to="/account" className="font-medium text-flame underline underline-offset-2 inline-block py-1">Choose your own password</Link>
    </div>
  )
}

// Shown to an admin who turned on "view as a student", so they never forget it is on.
function PreviewBanner() {
  const { isAdmin } = useAuth()
  if (!isAdmin || !previewingAsStudent()) return null
  return (
    <div className="bg-cobalt-pale border-b border-cobalt/20 px-4 py-2.5 text-center text-[13.5px]" data-testid="preview-banner">
      You are viewing Alma Online as a student.{' '}
      <Link to="/account" className="font-medium text-cobalt underline underline-offset-2 inline-block py-1">Go back to admin view</Link>
    </div>
  )
}

// "/" is the public landing page for visitors and the personal dashboard for students.
function Root() {
  const { user, profile, profileError, refreshProfile } = useAuth()
  if (!user) return <Home />
  if (profileError) {
    return (
      <div className="max-w-[420px] mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-xl font-semibold mb-3">We could not load your account</h1>
        <p className="text-sm text-graphite/65 mb-6">Check your internet connection and try again. Your courses and progress are safe.</p>
        <button onClick={refreshProfile} className="press bg-cobalt text-white px-6 py-3 rounded font-medium text-sm">Try again</button>
      </div>
    )
  }
  if (profile === undefined) return <Splash />
  if (profile?.track === 'jamb') return <Navigate to="/jamb" replace />
  if (profile?.track === 'postutme') return <Navigate to="/postutme" replace />
  if (!profile?.faculty) return <Navigate to={profile?.level ? '/pick-faculty' : '/pick-level'} replace />
  if (!profile.courses?.length) {
    // Only 100 level has courses so far; higher levels wait on a short notice page.
    if (effectiveLevel(profile) > 100) return <Navigate to="/level-soon" replace />
    // New students pick a department first when we have department lists for their faculty.
    if (!profile.programme && programmesFor(profile.faculty).length) return <Navigate to="/pick-programme" replace />
    return <Navigate to="/add-courses" replace />
  }
  return <Dashboard />
}

export default function App() {
  const { loading } = useAuth()
  const location = useLocation()
  if (loading) return <Splash />
  return (
    <>
    <AppHeader />
    <UpdatePrompt />
    <PicturePrompt />
    <PasswordBanner />
    <PreviewBanner />
    <div key={location.pathname} className="page-in">
    <Routes location={location}>
      <Route path="/" element={<Root />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/pick-track" element={<RequireAuth><PickTrack /></RequireAuth>} />
      <Route path="/pick-level" element={<RequireAuth><OnlyFor group="uni"><PickLevel /></OnlyFor></RequireAuth>} />
      <Route path="/pick-pace" element={<RequireAuth><OnlyFor group="uni"><PickPace /></OnlyFor></RequireAuth>} />
      <Route path="/level-soon" element={<RequireAuth><OnlyFor group="uni"><LevelSoon /></OnlyFor></RequireAuth>} />
      <Route path="/tools" element={<RequireAuth><Tools /></RequireAuth>} />
      <Route path="/tools/calculator" element={<RequireAuth><Calculator /></RequireAuth>} />
      <Route path="/tools/converter" element={<RequireAuth><Converter /></RequireAuth>} />
      <Route path="/tools/solver" element={<RequireAuth><Solver /></RequireAuth>} />
      <Route path="/tools/periodic-table" element={<RequireAuth><PeriodicTable /></RequireAuth>} />
      <Route path="/tools/constants" element={<RequireAuth><Constants /></RequireAuth>} />
      <Route path="/tools/flashcards" element={<RequireAuth><Flashcards /></RequireAuth>} />
      <Route path="/tools/gpa" element={<RequireAuth><OnlyFor group="uni"><GpaPlanner /></OnlyFor></RequireAuth>} />
      <Route path="/tools/timetable" element={<RequireAuth><Timetable /></RequireAuth>} />
      {/* open to everyone, so a friend can play straight from a link before signing up */}
      <Route path="/challenge" element={<Challenge />} />
      <Route path="/challenge/:code/:seed?" element={<Challenge />} />
      <Route path="/promotion" element={<RequireAuth><OnlyFor group="uni"><Promotion /></OnlyFor></RequireAuth>} />
      <Route path="/pick-faculty" element={<RequireAuth><OnlyFor group="uni"><PickFaculty /></OnlyFor></RequireAuth>} />
      <Route path="/pick-department" element={<RequireAuth><OnlyFor group="uni"><PickDepartment /></OnlyFor></RequireAuth>} />
      <Route path="/pick-programme" element={<RequireAuth><OnlyFor group="uni"><PickProgramme /></OnlyFor></RequireAuth>} />
      <Route path="/add-courses" element={<RequireAuth><OnlyFor group="uni"><AddCourses /></OnlyFor></RequireAuth>} />
      <Route path="/leaderboard" element={<RequireAuth><Leaderboard /></RequireAuth>} />
      <Route path="/jamb/mocks" element={<RequireAuth><OnlyFor group="exam"><MockHub track="jamb" /></OnlyFor></RequireAuth>} />
      <Route path="/postutme/mocks" element={<RequireAuth><OnlyFor group="exam"><MockHub track="postutme" /></OnlyFor></RequireAuth>} />
      <Route path="/jamb" element={<RequireAuth><OnlyFor group="exam"><Jamb /></OnlyFor></RequireAuth>} />
      <Route path="/postutme" element={<RequireAuth><OnlyFor group="exam"><PostUtme /></OnlyFor></RequireAuth>} />
      <Route path="/postutme/cbt" element={<RequireAuth><OnlyFor group="exam"><CbtMode track="postutme" /></OnlyFor></RequireAuth>} />
      <Route path="/postutme/fresh" element={<RequireAuth><OnlyFor group="exam"><PostUtmeFresh /></OnlyFor></RequireAuth>} />
      <Route path="/postutme/progress" element={<RequireAuth><OnlyFor group="exam"><PostUtmeProgress /></OnlyFor></RequireAuth>} />
      <Route path="/postutme/drill/:code/:topicId" element={<RequireAuth><OnlyFor group="exam"><PostUtmeDrill /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/cbt" element={<RequireAuth><OnlyFor group="exam"><CbtMode track="jamb" /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/progress" element={<RequireAuth><OnlyFor group="exam"><PostUtmeProgress track="jamb" /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/past" element={<RequireAuth><OnlyFor group="exam"><JambPast /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/past/:code" element={<RequireAuth><OnlyFor group="exam"><JambPast /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/past/:code/:year" element={<RequireAuth><OnlyFor group="exam"><JambPastYear /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/subject/:code" element={<RequireAuth><OnlyFor group="exam"><JambSubject /></OnlyFor></RequireAuth>} />
      <Route path="/jamb/mock" element={<RequireAuth><OnlyFor group="exam"><JambMock /></OnlyFor></RequireAuth>} />
      <Route path="/course/:code" element={<RequireAuth><CourseTopics /></RequireAuth>} />
      <Route path="/course/:code/read/:topicId" element={<RequireAuth><TopicGate><Reader /></TopicGate></RequireAuth>} />
      <Route path="/course/:code/practice/:topicId" element={<RequireAuth><TopicGate><Practice /></TopicGate></RequireAuth>} />
      <Route path="/course/:code/test" element={<RequireAuth><ExamGate><TestGate><Test /></TestGate></ExamGate></RequireAuth>} />
      <Route path="/unlock" element={<RequireAuth><Unlock /></RequireAuth>} />
      <Route path="/payment/done" element={<RequireAuth><PaymentDone /></RequireAuth>} />
      <Route path="/results" element={<RequireAuth><OnlyFor group="uni"><Results /></OnlyFor></RequireAuth>} />
      <Route path="/daily" element={<RequireAuth><DailyChallenge /></RequireAuth>} />
      <Route path="/achievements" element={<RequireAuth><Achievements /></RequireAuth>} />
      <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
      <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
      <Route path="/promoter" element={<RequireAuth><Promoter /></RequireAuth>} />
      <Route
        path="/admin/inbox"
        element={
          <RequireAuth>
            <Suspense fallback={<Splash />}>
              <AdminInbox />
            </Suspense>
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <Suspense fallback={<Splash />}>
              <Admin />
            </Suspense>
          </RequireAuth>
        }
      />
    </Routes>
    </div>
    </>
  )
}
