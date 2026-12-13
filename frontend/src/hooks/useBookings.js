import { useCallback, useEffect, useState } from 'react'
import { listMyBookings } from '../api/bookings'
import { useAuth } from '../context/AuthContext'

/** Loads the logged-in user's bookings. `reload` refetches after a change. */
export function useBookings() {
  const { token } = useAuth()
  const [state, setState] = useState({ bookings: null, error: '' })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false // a slow response must not overwrite a newer one
    ;(async () => {
      try {
        const bookings = await listMyBookings(token)
        if (!cancelled) setState({ bookings, error: '' })
      } catch (error) {
        if (!cancelled) setState({ bookings: null, error: error.message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return {
    bookings: state.bookings,
    error: state.error,
    loading: state.bookings === null && !state.error,
    reload,
  }
}
