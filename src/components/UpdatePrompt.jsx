import React from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

// Installed apps keep serving the copy they saved until told to refresh. This looks for a new version
// when the app is opened or comes back to the front (and once an hour), then offers a one-tap update.
// It never reloads on its own, so nobody loses a half-finished quiz.
const CHECK_EVERY_MS = 60 * 60 * 1000

export default function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => { try { registration.update() } catch { /* offline: try again later */ } }
      setInterval(check, CHECK_EVERY_MS)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    }
  })
  if (!needRefresh) return null
  return (
    <div className="fixed bottom-4 inset-x-4 z-50 flex justify-center" role="status" data-testid="update-prompt">
      <div className="bg-graphite text-white rounded-xl shadow-lg px-4 py-3 flex items-center gap-3 max-w-[420px] w-full">
        <span className="text-sm flex-1">A new version of Alma Online is ready.</span>
        <button onClick={() => setNeedRefresh(false)} className="text-sm text-white/65 px-2 py-2">Later</button>
        <button onClick={() => updateServiceWorker(true)} className="press bg-flame text-white text-sm font-medium px-4 py-2 rounded" data-testid="update-now">Update</button>
      </div>
    </div>
  )
}
