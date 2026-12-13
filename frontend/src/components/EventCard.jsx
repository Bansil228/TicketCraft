import { categoryLabel, formatDateTime, formatPrice, seatsLabel } from '../lib/format'
import Button from './Button'

// Each category gets its own accent so the grid is easy to scan.
const CATEGORY_STYLES = {
  concert: 'from-purple-700 to-fuchsia-900',
  conference: 'from-teal-700 to-emerald-900',
  sports: 'from-emerald-600 to-green-900',
  theatre: 'from-amber-600 to-yellow-900',
}

// Decorative glyph per category (24x24 outline paths).
const CATEGORY_ICONS = {
  concert: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  conference: 'M17 20h5v-2a4 4 0 0 0-3-3.9M9 20H2v-2a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v2h-4zm0-8a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8-1a3 3 0 1 0 0-6',
  sports: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-18v18M3 12h18',
  theatre: 'M4 4h16v6a8 8 0 0 1-16 0V4zm4 5h.01M16 9h.01M9 14c1 1.2 2 1.5 3 1.5s2-.3 3-1.5',
}

const LOW_SEATS = 10

/**
 * One upcoming event on the dashboard, with a Book button that calls `onBook(event)`.
 * `now` (ms) comes from the parent, so the card can't go stale or depend on the clock itself.
 */
export default function EventCard({ event, now, onBook }) {
  const soldOut = event.seats_available === 0
  const started = new Date(event.starts_at).getTime() <= now
  const sellingFast = !soldOut && event.seats_available <= LOW_SEATS
  const start = new Date(event.starts_at)
  const gradient = CATEGORY_STYLES[event.category]

  return (
    <article className="group animate-fade-up flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-neon/60 hover:shadow-[0_0_24px_rgba(168,85,247,0.3)]">
      {/* Ticket header: category gradient with a big date stamp. */}
      <div className={`relative flex items-center justify-between bg-gradient-to-br ${gradient} px-5 py-4 text-white`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-9 w-9 opacity-90 transition duration-300 group-hover:scale-110 group-hover:-rotate-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={CATEGORY_ICONS[event.category]} />
        </svg>
        <div aria-hidden="true" className="text-right leading-none">
          <p className="text-3xl font-extrabold">{start.getDate()}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest opacity-90">
            {start.toLocaleString('en-IN', { month: 'short' })}
          </p>
        </div>
        {sellingFast && (
          <span className="absolute left-5 top-full -translate-y-1/2 rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-forest shadow">
            Selling fast
          </span>
        )}
      </div>

      {/* Perforation with side notches, like a torn ticket stub. */}
      <div aria-hidden="true" className="relative">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-neon/30 bg-forest" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-neon/30 bg-forest" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 pt-6">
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
        <div className="mt-auto flex items-end justify-between border-t border-dashed border-slate-200 pt-4">
          <span className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticket_price)}</span>
          <span className={`text-sm font-semibold ${soldOut ? 'text-red-400' : sellingFast ? 'text-amber-400' : 'text-emerald-400'}`}>
            {seatsLabel(event.seats_available)}
          </span>
        </div>
        {started && <p className="text-sm font-medium text-amber-400">This event has already started</p>}
        <Button
          aria-label={`Book ${event.name}`}
          disabled={soldOut || started}
          onClick={() => onBook(event)}
          className="w-full hover:-translate-y-0.5 active:translate-y-0"
        >
          Book
        </Button>
      </div>
    </article>
  )
}
