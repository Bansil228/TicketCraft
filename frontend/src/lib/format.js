// Display helpers shared by the dashboard, the admin table and the event form.

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export const formatDateTime = (iso) => dateTimeFormat.format(new Date(iso))

// Indian rupees with Indian digit grouping, e.g. 150000 -> "₹1,50,000.00".
const priceFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export const formatPrice = (price) => priceFormat.format(Number(price))

/** "concert" -> "Concert" */
export const categoryLabel = (category) => category.charAt(0).toUpperCase() + category.slice(1)

/** plural(2, 'ticket') -> "2 tickets"; plural(1, 'ticket') -> "1 ticket" */
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export const seatsLabel = (seats) => (seats === 0 ? 'Sold out' : `${plural(seats, 'seat')} left`)

const pad = (n) => String(n).padStart(2, '0')

/** ISO instant -> the "YYYY-MM-DDTHH:mm" local time that <input type="datetime-local"> uses. */
export function toLocalInputValue(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
