import { plural } from '../lib/format'

// Client-side check for the ticket count. The backend enforces the same rules atomically,
// so a seat taken by someone else in the meantime is still caught there.

/** Returns an error message for the ticket count, or '' when it is valid. */
export function validateTickets(value, seatsAvailable) {
  const tickets = Number(value)
  if (value === '' || !Number.isInteger(tickets) || tickets < 1) {
    return 'Tickets must be a whole number of at least 1'
  }
  if (tickets > seatsAvailable) {
    return `Only ${plural(seatsAvailable, 'seat')} available`
  }
  return ''
}
