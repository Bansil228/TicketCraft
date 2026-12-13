import { useCallback, useEffect, useState } from 'react'
import { listEvents } from '../api/events'
import { useAuth } from '../context/AuthContext'

/** Loads the upcoming events for the logged-in user. `reload` refetches after a change. */
export function useEvents() {
  const { token } = useAuth()
  const [state, setState] = useState({ events: null, error: '' })

  const reload = useCallback(async () => {
    try {
      setState({ events: await listEvents(token), error: '' })
    } catch (error) {
      setState({ events: null, error: error.message })
    }
  }, [token])

  useEffect(() => {
    reload()
  }, [reload])

  return { events: state.events, error: state.error, loading: state.events === null && !state.error, reload }
}
