import { request } from './client'

/** Upcoming events, soonest first. */
export const listEvents = (token) => request('/api/events', { token })

/** Admin: creates an event, seats included. */
export const createEvent = (token, event) =>
  request('/api/events', { method: 'POST', body: event, token })

/** Admin: replaces an event's editable fields. Seats change only via addSeats or bookings. */
export const updateEvent = (token, eventId, event) =>
  request(`/api/events/${eventId}`, { method: 'PUT', body: event, token })

/** Admin: deletes an event that has no bookings. */
export const deleteEvent = (token, eventId) =>
  request(`/api/events/${eventId}`, { method: 'DELETE', token })

/** Admin: adds seats to an event and resolves with the updated event. */
export const addSeats = (token, eventId, seats) =>
  request(`/api/events/${eventId}/add-seats`, { method: 'POST', body: { seats }, token })
