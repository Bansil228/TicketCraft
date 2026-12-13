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
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming events</h1>
      <p className="mt-1 mb-8 text-slate-500">Find something great and book your tickets.</p>

      {notice && (
        <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800">
          <p className="font-medium">{notice}</p>
          <Link to="/bookings" className="font-semibold text-emerald-700 underline">
            View my bookings
          </Link>
        </div>
      )}

      <EventFilters onSearch={setFilters} />

      <FormError message={error} />
      {loading && <PageLoader label="Loading events…" />}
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
            <p className="mb-4 text-sm font-medium text-slate-500">
              {plural(events.length, 'event')} found
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} now={now} onBook={setBookingEvent} />
            ))}
          </div>
        </>
      )}

      {bookingEvent && (
        <BookingDialog event={bookingEvent} onBooked={handleBooked} onClose={() => setBookingEvent(null)} />
      )}
    </>
  )
}
