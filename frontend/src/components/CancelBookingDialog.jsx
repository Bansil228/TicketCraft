import { cancelBooking } from '../api/bookings'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import Button from './Button'
import FormError from './FormError'
import Modal from './Modal'

/** Asks before cancelling a booking. Server refusals (such as the event having started) show inline. */
export default function CancelBookingDialog({ booking, onCancelled, onClose }) {
  const { token } = useAuth()
  const { submit, submitting, error } = useFormSubmit(async () => {
    await cancelBooking(token, booking.id)
    onCancelled()
  })

  return (
    <Modal title="Cancel this booking?" onClose={onClose}>
      <div className="space-y-4">
        <FormError message={error} />
        <p className="text-slate-600">
          Your {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} for <strong>{booking.event.name}</strong>{' '}
          will be released.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>
            Keep booking
          </Button>
          <Button variant="danger" onClick={() => submit()} disabled={submitting}>
            Yes, cancel booking
          </Button>
        </div>
      </div>
    </Modal>
  )
}
