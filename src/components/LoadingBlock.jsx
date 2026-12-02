import React from 'react'

// Shown while a course's lessons / questions / notes download (a second or two on a slow
// connection), and when the download fails. Course content is cached after the first visit.
export default function LoadingBlock({ state, label = 'Loading' }) {
  if (state?.status === 'error') {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-20 text-center" role="alert" data-testid="load-error">
        <p className="font-display text-lg font-semibold mb-2">This could not be loaded</p>
        <p className="text-sm text-graphite/65 mb-6">
          Check your internet connection and try again. Once a course has opened successfully, it stays available offline.
        </p>
        <button onClick={state.retry} className="press bg-cobalt text-white px-6 py-3 rounded font-medium text-sm">
          Try again
        </button>
      </div>
    )
  }
  return (
    <div className="max-w-[640px] mx-auto px-6 py-16" role="status" aria-live="polite" data-testid="loading-block">
      <span className="sr-only">{label}…</span>
      <div className="animate-pulse space-y-4" aria-hidden="true">
        <div className="h-3 w-24 bg-paper-2 rounded" />
        <div className="h-7 w-3/4 bg-paper-2 rounded" />
        <div className="h-4 w-full bg-paper-2 rounded" />
        <div className="h-4 w-11/12 bg-paper-2 rounded" />
        <div className="h-4 w-2/3 bg-paper-2 rounded" />
      </div>
    </div>
  )
}
