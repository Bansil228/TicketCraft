import { request } from './client'

/** Books `tickets` tickets for an event and resolves with the new booking. */
export const bookEvent = (token, eventId, tickets) =>
  request(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets }, token })

/** The logged-in user's bookings, newest first. */
export const listMyBookings = (token) => request('/api/bookings/me', { token })

/** Cancels one of the user's bookings and resolves with the updated booking. */
export const cancelBooking = (token, bookingId) =>
  request(`/api/bookings/${bookingId}/cancel`, { method: 'POST', token })
