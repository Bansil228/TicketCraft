import { useState } from 'react'
import { Link } from 'react-router-dom'
import BookingDialog from '../components/BookingDialog'
import EmptyState from '../components/EmptyState'
import EventCard from '../components/EventCard'
import EventFilters from '../components/EventFilters'
import FormError from '../components/FormError'
import PageLoader from '../components/PageLoader'
import { useEvents } from '../hooks/useEvents'
import { useNow } from '../hooks/useNow'
import { plural } from '../lib/format'

/** Home page: search filters and every matching upcoming event as a bookable card. */
export default function DashboardPage() {
  const [filters, setFilters] = useState({})
  const { events, error, loading, reload } = useEvents(filters)
  const now = useNow()
  const [bookingEvent, setBookingEvent] = useState(null) // the event whose dialog is open
  const [notice, setNotice] = useState('') // confirmation shown after a booking
  const isSearching = Object.keys(filters).length > 0

  function handleBooked(booking) {
    const { tickets, event } = booking
    setBookingEvent(null)
    setNotice(`Booked ${plural(tickets, 'ticket')} for ${event.name}.`)
    reload() // seats changed, so show the current numbers
  }

  return (
    <>
      <section className="animate-fade-up relative mb-6 overflow-hidden rounded-2xl border border-neon/40 bg-gradient-to-br from-forest via-[#0f2b1d] to-surface px-5 py-4 text-white shadow-[0_0_30px_rgba(168,85,247,0.2)] sm:rounded-3xl sm:px-8 sm:py-6">
        {/* Decorative glows and floating tickets, hidden from assistive tech. */}
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-neon/20 blur-3xl" />
        <svg aria-hidden="true" viewBox="0 0 64 40" style={{ '--tilt': '12deg' }} className="animate-float absolute right-8 top-6 hidden h-20 w-32 text-gold/15 sm:block" fill="currentColor">
          <path d="M4 6h56v10a4 4 0 0 0 0 8v10H4V24a4 4 0 0 0 0-8z" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 64 40" style={{ '--tilt': '-8deg' }} className="animate-float absolute bottom-6 right-32 hidden h-14 w-24 text-neon/30 [animation-delay:1.5s] md:block" fill="currentColor">
          <path d="M4 6h56v10a4 4 0 0 0 0 8v10H4V24a4 4 0 0 0 0-8z" />
        </svg>
        <div className="relative max-w-xl">
          <h1 className="text-shine text-2xl font-extrabold tracking-tight sm:text-4xl">Upcoming events</h1>
          <p className="mt-1 text-sm text-sage sm:text-base">Find something great and book your tickets.</p>
        </div>
      </section>

      {notice && (
        <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-5 py-4 text-emerald-200">
          <p className="font-medium">{notice}</p>
          <Link to="/bookings" className="font-semibold text-emerald-300 underline">
            View my bookings
          </Link>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <EventFilters onSearch={setFilters} />
        <div>
          <FormError message={error} />
          {loading && <PageLoader label="Loading events…" skeleton="cards" />}
          {events?.length === 0 && (
            <EmptyState>
              {isSearching
                ? 'No events match your search. Try changing or clearing the filters.'
                : 'No upcoming events right now. Check back soon!'}
            </EmptyState>
          )}
          {events?.length > 0 && (
            <>
              {isSearching && (
                <p className="mb-4 text-sm font-medium text-slate-500">{plural(events.length, 'event')} found</p>
              )}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} now={now} onBook={setBookingEvent} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {bookingEvent && (
        <BookingDialog event={bookingEvent} onBooked={handleBooked} onClose={() => setBookingEvent(null)} />
      )}
    </>
  )
}
