import { useCallback, useEffect, useState } from 'react'
import { listEvents } from '../api/events'
import { useAuth } from '../context/AuthContext'

/**
 * Loads the upcoming events for the logged-in user. `reload` refetches after a change;
 * the previous list stays on screen until the new one arrives, so the page doesn't flicker.
 */
export function useEvents() {
  const { token } = useAuth()
  const [state, setState] = useState({ events: null, error: '' })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false // a slow response must not overwrite a newer one
    ;(async () => {
      try {
        const events = await listEvents(token)
        if (!cancelled) setState({ events, error: '' })
      } catch (error) {
        if (!cancelled) setState({ events: null, error: error.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { events: state.events, error: state.error, loading: state.events === null && !state.error, reload }
}
