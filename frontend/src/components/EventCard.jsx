import { categoryLabel, formatDateTime, formatPrice, seatsLabel } from '../lib/format'
import Button from './Button'

// Each category gets its own accent so the grid is easy to scan.
const CATEGORY_STYLES = {
  concert: 'from-fuchsia-500 to-purple-600',
  conference: 'from-sky-500 to-indigo-600',
  sports: 'from-emerald-500 to-teal-600',
  theatre: 'from-amber-400 to-orange-500',
}

/**
 * One upcoming event on the dashboard, with a Book button that calls `onBook(event)`.
 * `now` (ms) comes from the parent, so the card can't go stale or depend on the clock itself.
 */
export default function EventCard({ event, now, onBook }) {
  const soldOut = event.seats_available === 0
  const started = new Date(event.starts_at).getTime() <= now
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`h-2 bg-gradient-to-r ${CATEGORY_STYLES[event.category]}`} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <span className="w-fit rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          {categoryLabel(event.category)}
        </span>
        <h3 className="text-lg font-bold text-slate-900">{event.name}</h3>
        <div className="space-y-1 text-sm text-slate-600">
          <p>{event.venue}</p>
          <p>
            <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between pt-3">
          <span className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticket_price)}</span>
          <span className={`text-sm font-semibold ${soldOut ? 'text-red-600' : 'text-emerald-600'}`}>
            {seatsLabel(event.seats_available)}
          </span>
        </div>
        {started && <p className="text-sm font-medium text-amber-600">This event has already started</p>}
        <Button
          aria-label={`Book ${event.name}`}
          disabled={soldOut || started}
          onClick={() => onBook(event)}
          className="w-full"
        >
          Book
        </Button>
      </div>
    </article>
  )
}
