import { cancelBooking } from '../api/bookings'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import Button from './Button'
import { plural } from '../lib/format'
import DialogActions from './DialogActions'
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
          Your {plural(booking.tickets, 'ticket')} for <strong>{booking.event.name}</strong> will be released.
        </p>
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Keep booking
          </Button>
          <Button variant="danger" onClick={() => submit()} disabled={submitting}>
            Yes, cancel booking
          </Button>
        </DialogActions>
      </div>
    </Modal>
  )
}
