// Client-side checks for the admin event form. The backend re-validates everything.

/**
 * Returns a { field: message } object; empty means the form is valid.
 * `values` holds the raw strings from the inputs; `requireSeats` is false when editing,
 * because seats change only through bookings and the add-seats action.
 */
export function validateEvent(values, { requireSeats }) {
  const errors = {}
  if (!values.event_code.trim()) errors.event_code = 'Event code is required'
  if (!values.name.trim()) errors.name = 'Name is required'
  if (!values.venue.trim()) errors.venue = 'Venue is required'

  if (!values.starts_at) errors.starts_at = 'Date and time is required'
  else if (new Date(values.starts_at) <= new Date()) errors.starts_at = 'Start time must be in the future'

  if (values.ticket_price === '') errors.ticket_price = 'Ticket price is required'
  else if (!(Number(values.ticket_price) >= 0)) errors.ticket_price = 'Ticket price must be 0 or more'

  if (requireSeats) {
    if (values.seats_available === '') errors.seats_available = 'Seats available is required'
    else if (!isWholeNumber(values.seats_available, 0)) {
      errors.seats_available = 'Seats must be a whole number of 0 or more'
    }
  }
  return errors
}

/** Returns an error message for the add-seats input, or '' when it is valid. */
export function validateSeatsToAdd(value) {
  return isWholeNumber(value, 1) ? '' : 'Enter a whole number of at least 1'
}

function isWholeNumber(value, min) {
  const number = Number(value)
  return value !== '' && Number.isInteger(number) && number >= min
}
