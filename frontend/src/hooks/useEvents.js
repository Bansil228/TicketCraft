import { useCallback, useEffect, useState } from 'react'
import { listEvents, searchEvents } from '../api/events'
import { useAuth } from '../context/AuthContext'

const NO_FILTERS = {}

/**
 * Loads the upcoming events for the logged-in user: all of them, or only those matching
 * `filters` (see searchEvents). `reload` refetches after a change; the previous list stays
 * on screen until the new one arrives, so the page doesn't flicker.
 */
export function useEvents(filters = NO_FILTERS) {
  const { token } = useAuth()
  const [state, setState] = useState({ events: null, error: '' })
  const [reloadCount, setReloadCount] = useState(0)
  // A string key, so a new-but-equal filters object doesn't trigger a refetch.
  const filtersKey = JSON.stringify(filters)

  useEffect(() => {
    let cancelled = false // a slow response must not overwrite a newer one
    const activeFilters = JSON.parse(filtersKey)
    const hasFilters = Object.keys(activeFilters).length > 0
    ;(async () => {
      try {
        const events = hasFilters ? await searchEvents(token, activeFilters) : await listEvents(token)
        if (!cancelled) setState({ events, error: '' })
      } catch (error) {
        if (!cancelled) setState({ events: null, error: error.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, filtersKey, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { events: state.events, error: state.error, loading: state.events === null && !state.error, reload }
}
