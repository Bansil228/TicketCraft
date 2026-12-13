import { categoryLabel, formatDateTime, formatPrice } from '../lib/format'
import Button from './Button'

const STATUS_STYLES = {
  confirmed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-slate-100 text-slate-500',
}

/** One of the user's bookings. The Cancel button shows only while the server allows it. */
export default function BookingCard({ booking, onCancel }) {
  const { event } = booking
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-bold text-slate-900">{event.name}</h3>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[booking.status]}`}>
            {categoryLabel(booking.status)}
          </span>
        </div>
        <p className="text-sm text-slate-600">{event.venue}</p>
        <p className="text-sm text-slate-600">
          <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
        </p>
        <p className="text-xs text-slate-400">{`Booked on ${formatDateTime(booking.booked_at)}`}</p>
      </div>
      <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:gap-2">
        <div className="text-right">
          <p className="text-sm text-slate-500">{`${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'}`}</p>
          <p className="text-xl font-extrabold text-slate-900">{formatPrice(booking.total_price)}</p>
        </div>
        {booking.can_cancel && (
          <Button
            variant="secondary"
            aria-label={`Cancel booking for ${event.name}`}
            onClick={() => onCancel(booking)}
            className="px-4 py-2 text-sm"
          >
            Cancel
          </Button>
        )}
      </div>
    </article>
  )
}
