import { useState } from 'react'
import { addSeats } from '../api/events'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { validateSeatsToAdd } from '../validation/eventValidation'
import Button from './Button'
import DialogActions from './DialogActions'
import FormError from './FormError'
import FormField from './FormField'
import Modal from './Modal'
import SubmitButton from './SubmitButton'

/** Adds seats to an event (admin). */
export default function AddSeatsDialog({ event, onAdded, onClose }) {
  const { token } = useAuth()
  const [seats, setSeats] = useState('')
  const [fieldError, setFieldError] = useState('')
  const { submit, submitting, error } = useFormSubmit(async () => {
    const count = Number(seats)
    await addSeats(token, event.id, count)
    onAdded(count)
  })

  function handleSubmit(e) {
    e.preventDefault()
    const message = validateSeatsToAdd(seats)
    setFieldError(message)
    if (!message) submit()
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={error} />
        <p className="text-sm text-slate-500">Currently {event.seats_available} seats available.</p>
        <FormField id="seats" type="number" min="1" step="1" label="Seats to add" placeholder="e.g. 50" value={seats}
          onChange={(e) => setSeats(e.target.value)} error={fieldError} />
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton submitting={submitting} busyLabel="Adding…">
            Add seats
          </SubmitButton>
        </DialogActions>
      </form>
    </Modal>
  )
}
