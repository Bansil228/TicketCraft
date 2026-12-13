// The backend filters events by whole UTC days, but people think in their own local days.
// To get the local-day answer without touching the backend, the dashboard asks the server
// for one extra day on each side (widenDateRange) and then keeps only the events whose
// local date really is inside the range (isInLocalDateRange).

const ONE_DAY_MS = 24 * 60 * 60 * 1000

/** Shifts a 'YYYY-MM-DD' string by whole days (calendar arithmetic in UTC, so DST can't interfere). */
function shiftDay(isoDate, days) {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * ONE_DAY_MS).toISOString().slice(0, 10)
}

/** Local 'YYYY-MM-DD' of an instant, as the user's clock shows it. */
function localDay(isoInstant) {
  const date = new Date(isoInstant)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Filters to send to the API: date_from one day earlier and date_to one day later. */
export function widenDateRange(filters) {
  const widened = { ...filters }
  if (filters.date_from) widened.date_from = shiftDay(filters.date_from, -1)
  if (filters.date_to) widened.date_to = shiftDay(filters.date_to, 1)
  return widened
}

/** True when the event's local start day is within date_from..date_to (both inclusive, both optional). */
export function isInLocalDateRange(event, { date_from: from, date_to: to }) {
  const day = localDay(event.starts_at)
  return (!from || day >= from) && (!to || day <= to)
}
