import { useState } from 'react'
import { Link } from 'react-router-dom'
import BookingCard from '../components/BookingCard'
import CancelBookingDialog from '../components/CancelBookingDialog'
import EmptyState from '../components/EmptyState'
import FormError from '../components/FormError'
import PageLoader from '../components/PageLoader'
import { useToast } from '../context/ToastContext'
import { useBookings } from '../hooks/useBookings'

/** The logged-in user's bookings, with a Cancel action where it is still allowed. */
export default function MyBookingsPage() {
  const { bookings, error, loading, reload } = useBookings()
  const { notify } = useToast()
  const [cancelling, setCancelling] = useState(null) // the booking whose dialog is open

  // After a cancellation: close the dialog and refetch, since the seats and status changed.
  const handleCancelled = () => {
    setCancelling(null)
    notify('Booking cancelled')
    reload()
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
      <p className="mt-1 mb-8 text-slate-500">Your tickets, newest first.</p>

      <FormError message={error} />
      {loading && <PageLoader label="Loading bookings…" skeleton="rows" />}
      {bookings?.length === 0 && (
        <EmptyState>
          You have no bookings yet.{' '}
          <Link to="/" className="font-semibold text-brand-600">
            Browse events
          </Link>
        </EmptyState>
      )}
      {bookings?.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={setCancelling} />
          ))}
        </div>
      )}

      {cancelling && (
        <CancelBookingDialog booking={cancelling} onCancelled={handleCancelled} onClose={() => setCancelling(null)} />
      )}
    </>
  )
}
