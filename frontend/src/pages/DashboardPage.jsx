import EventCard from '../components/EventCard'
import FormError from '../components/FormError'
import PageLoader from '../components/PageLoader'
import { useEvents } from '../hooks/useEvents'

/** Home page: every upcoming event as a card. */
export default function DashboardPage() {
  const { events, error, loading } = useEvents()

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming events</h1>
      <p className="mt-1 mb-8 text-slate-500">Find something great and book your tickets.</p>

      <FormError message={error} />
      {loading && <PageLoader label="Loading events…" />}
      {events?.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No upcoming events right now. Check back soon!
        </p>
      )}
      {events?.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </>
  )
}
