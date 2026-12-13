import { useState } from 'react'
import { bookEvent } from '../api/bookings'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { formatPrice } from '../lib/format'
import { validateTickets } from '../validation/bookingValidation'
import Button from './Button'
import DialogActions from './DialogActions'
import FormError from './FormError'
import FormField from './FormField'
import Modal from './Modal'
import SubmitButton from './SubmitButton'

/** Lets the user choose how many tickets to book for `event`. */
export default function BookingDialog({ event, onBooked, onClose }) {
  const { token } = useAuth()
  const [tickets, setTickets] = useState('1')
  const [fieldError, setFieldError] = useState('')
  const { submit, submitting, error } = useFormSubmit(async () => {
    onBooked(await bookEvent(token, event.id, Number(tickets)))
  })

  const count = Number(tickets)
  const total = Number.isInteger(count) && count >= 1 ? formatPrice(event.ticket_price * count) : '—'

  function handleSubmit(e) {
    e.preventDefault()
    const message = validateTickets(tickets, event.seats_available)
    setFieldError(message)
    if (!message) submit()
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={error} />
        <p className="text-sm text-slate-500">{`${formatPrice(event.ticket_price)} per ticket`}</p>
        <FormField
          id="tickets"
          type="number"
          min="1"
          max={event.seats_available}
          step="1"
          label="Number of tickets"
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          error={fieldError}
        />
        <p className="text-lg font-semibold text-slate-900">
          Total: <span className="text-brand-600">{total}</span>
        </p>
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton submitting={submitting} busyLabel="Booking…">
            Confirm booking
          </SubmitButton>
        </DialogActions>
      </form>
    </Modal>
  )
}
