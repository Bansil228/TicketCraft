// Client-side checks for the event search form. They mirror the backend's rules
// (no reversed ranges, no negative prices); the server still validates everything.

/** Returns a { field: message } object; empty means the filters are valid. */
export function validateFilters({ date_from, date_to, min_price, max_price }) {
  const errors = {}
  if (min_price !== '' && Number(min_price) < 0) errors.min_price = 'Min price must be 0 or more'
  if (max_price !== '' && Number(max_price) < 0) errors.max_price = 'Max price must be 0 or more'

  if (!errors.min_price && !errors.max_price && min_price !== '' && max_price !== '' && Number(min_price) > Number(max_price)) {
    errors.max_price = 'Min price must not be above max price'
  }
  if (date_from && date_to && date_from > date_to) errors.date_to = 'From date must not be after to date'
  return errors
}

/** Keeps only the filters the user filled in, with text trimmed. */
export function toActiveFilters(values) {
  const active = {}
  for (const [key, value] of Object.entries(values)) {
    const cleaned = value.trim()
    if (cleaned !== '') active[key] = cleaned
  }
  return active
}
