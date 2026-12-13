// Client-side checks for the admin event form. The backend re-validates everything;
// the limits below mirror its schema so problems show next to the field.
import { priceProblem } from './priceRules'

const MAX_EVENT_CODE = 30
const MAX_TEXT = 200
const MAX_SEATS = 2_147_483_647
const MAX_SEATS_TO_ADD = 1_000_000

/**
 * Returns a { field: message } object; empty means the form is valid.
 * `values` holds the raw strings from the inputs; `requireSeats` is false when editing,
 * because seats change only through bookings and the add-seats action.
 */
export function validateEvent(values, { requireSeats }) {
  const errors = {}
  if (!values.event_code.trim()) errors.event_code = 'Event code is required'
  else if (values.event_code.trim().length > MAX_EVENT_CODE) {
    errors.event_code = `Event code must be ${MAX_EVENT_CODE} characters or fewer`
  }
  if (!values.name.trim()) errors.name = 'Name is required'
  else if (values.name.trim().length > MAX_TEXT) errors.name = `Name must be ${MAX_TEXT} characters or fewer`
  if (!values.venue.trim()) errors.venue = 'Venue is required'
  else if (values.venue.trim().length > MAX_TEXT) errors.venue = `Venue must be ${MAX_TEXT} characters or fewer`

  if (!values.starts_at) errors.starts_at = 'Date and time is required'
  else if (new Date(values.starts_at) <= new Date()) errors.starts_at = 'Start time must be in the future'

  if (values.ticket_price === '') errors.ticket_price = 'Ticket price is required'
  else {
    const problem = priceProblem(values.ticket_price)
    if (problem === 'invalid') errors.ticket_price = 'Ticket price must be 0 or more'
    if (problem === 'decimals') errors.ticket_price = 'Ticket price can have at most 2 decimal places'
    if (problem === 'too-large') errors.ticket_price = 'Ticket price is too large'
  }

  if (requireSeats) {
    if (values.seats_available === '') errors.seats_available = 'Seats available is required'
    else if (!isWholeNumber(values.seats_available, 0)) {
      errors.seats_available = 'Seats must be a whole number of 0 or more'
    } else if (Number(values.seats_available) > MAX_SEATS) errors.seats_available = 'Seats number is too large'
  }
  return errors
}

/** Returns an error message for the add-seats input, or '' when it is valid. */
export function validateSeatsToAdd(value) {
  if (!isWholeNumber(value, 1)) return 'Enter a whole number of at least 1'
  if (Number(value) > MAX_SEATS_TO_ADD) return 'You can add at most 1,000,000 seats at a time'
  return ''
}

function isWholeNumber(value, min) {
  const number = Number(value)
  return value !== '' && Number.isInteger(number) && number >= min
}
