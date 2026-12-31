import React from 'react'
import { BRAND } from '../config/brand.js'

// Full-screen loading page. It uses the same dark night background and lime accent as the landing page, and the same layout as the pre-load screen in index.html, so the first paint, the
// loading page and the landing page read as one continuous experience.
export default function Splash() {
  return (
    <div
      className="night-glow min-h-[100dvh] flex flex-col items-center justify-center text-white px-6 relative overflow-hidden"
      role="status"
      aria-live="polite"
      data-testid="splash"
    >
      <span className="sr-only">Loading {BRAND.NAME}…</span>
      <img
        src="/icons/icon-192.png"
        alt=""
        width="84"
        height="84"
        className="rounded-[24px] mb-6 splash-icon"
        aria-hidden="true"
      />
      <div className="font-display text-4xl font-extrabold tracking-tight">
        {BRAND.FIRST} <span className="text-zest">{BRAND.SECOND}</span>
      </div>
      <p className="mt-2 text-[15px] text-white/70">{BRAND.TAGLINE}</p>
      <div className="splash-meter mt-9" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </div>
      <p className="absolute bottom-7 text-[12px] text-white/55">{BRAND.POWERED_BY}</p>
    </div>
  )
}
