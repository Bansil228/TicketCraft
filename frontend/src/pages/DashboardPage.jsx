import { useState } from 'react'
import EmptyState from '../components/EmptyState'
import EventCard from '../components/EventCard'
import EventFilters from '../components/EventFilters'
import FormError from '../components/FormError'
import PageLoader from '../components/PageLoader'
import { useEvents } from '../hooks/useEvents'

/** Home page: search filters and every matching upcoming event as a card. */
export default function DashboardPage() {
  const [filters, setFilters] = useState({})
  const { events, error, loading } = useEvents(filters)
  const isSearching = Object.keys(filters).length > 0

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming events</h1>
      <p className="mt-1 mb-8 text-slate-500">Find something great and book your tickets.</p>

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
              {events.length} event{events.length === 1 ? '' : 's'} found
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
    </>
  )
}
