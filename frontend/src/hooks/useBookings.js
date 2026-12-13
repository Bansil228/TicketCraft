import { listMyBookings } from '../api/bookings'
import { useRemoteData } from './useRemoteData'

/** The logged-in user's bookings. Returns { bookings, error, loading, reload }. */
export function useBookings() {
  const { data, ...rest } = useRemoteData(listMyBookings)
  return { bookings: data, ...rest }
}
