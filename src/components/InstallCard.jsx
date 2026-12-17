import React, { useEffect, useState } from 'react'
import { readJson, writeJson } from '../lib/localJson.js'

// "Install the app" for the dashboard. Android and desktop Chrome/Edge offer a real install prompt.
// iPhone and iPad have none, so we show the three steps instead. Hidden once installed or dismissed.
const KEY = 'fc_install_dismissed'

function isInstalled() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  } catch { return false }
}
function isIos() {
  const ua = window.navigator.userAgent || ''
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1)
}

export default function InstallCard() {
  const [prompt, setPrompt] = useState(null)
  const [hidden, setHidden] = useState(() => isInstalled() || !!readJson(KEY, {}).at)
  const [steps, setSteps] = useState(false)

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e) }
    const onInstalled = () => { setPrompt(null); setHidden(true) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled) }
  }, [])

  const ios = isIos()
  if (hidden || (!prompt && !ios)) return null

  function dismiss() { writeJson(KEY, { at: Date.now() }); setHidden(true) }
  async function install() {
    if (!prompt) { setSteps((s) => !s); return }
    prompt.prompt()
    try { await prompt.userChoice } catch { /* closed */ }
    setPrompt(null)
  }

  return (
    <section className="bg-white border border-line rounded-xl p-4 sm:p-5 mb-5" data-testid="install-card">
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" width="44" height="44" className="rounded-xl flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-display text-[15px] font-semibold">Add Alma Online to your phone</div>
          <div className="text-[13px] text-graphite/60">Opens like an app, straight from your home screen.</div>
        </div>
        <button onClick={install} className="press bg-flame text-white text-sm font-medium px-4 py-2.5 rounded flex-shrink-0" data-testid="install-btn">
          {prompt ? 'Install' : steps ? 'Hide' : 'How'}
        </button>
        <button onClick={dismiss} aria-label="Dismiss" className="text-graphite/40 text-lg px-1.5 py-1 flex-shrink-0">×</button>
      </div>
      {steps && !prompt && (
        <ol className="mt-4 text-sm text-graphite/75 space-y-2 list-decimal pl-5" data-testid="install-steps">
          <li>Open this page in <strong>Safari</strong>.</li>
          <li>Tap the <strong>Share</strong> button (the square with an arrow pointing up).</li>
          <li>Scroll and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
        </ol>
      )}
    </section>
  )
}
