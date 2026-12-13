import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

/**
 * Loads data for the logged-in user. `load(token)` must return a promise, and should be
 * memoised (useCallback or a module-level function): a new `load` triggers a refetch.
 * `reload` refetches after a change; the previous data stays on screen until the new data
 * arrives, so the page doesn't flicker.
 */
export function useRemoteData(load) {
  const { token } = useAuth()
  const [state, setState] = useState({ data: null, error: '' })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false // a slow response must not overwrite a newer one
    ;(async () => {
      try {
        const data = await load(token)
        if (!cancelled) setState({ data, error: '' })
      } catch (error) {
        if (!cancelled) setState({ data: null, error: error.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, load, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { data: state.data, error: state.error, loading: state.data === null && !state.error, reload }
}
