import { useEffect, useState } from 'react'

/**
 * Runs an async loader and reports { status: 'idle' | 'loading' | 'ready' | 'error', data, retry }.
 * `key` says when the request changed (e.g. a different course or topic): until the new data
 * arrives the status is 'loading', never the previous request's data. Pass load = null to do nothing.
 */
export function useLoaded(load, key) {
  const [state, setState] = useState({ key: null, status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!load) return undefined
    let alive = true
    setState((s) => (s.key === key && s.status === 'loading' ? s : { key, status: 'loading' }))
    load().then(
      (data) => alive && setState({ key, status: 'ready', data }),
      (error) => alive && setState({ key, status: 'error', error })
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const retry = () => setAttempt((a) => a + 1)
  if (!load) return { status: 'idle', data: undefined, retry }
  if (state.key !== key) return { status: 'loading', data: undefined, retry }
  return { status: state.status, data: state.data, retry }
}
