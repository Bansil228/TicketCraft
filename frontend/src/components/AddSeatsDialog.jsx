import { useState } from 'react'
import { addSeats } from '../api/events'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { validateSeatsToAdd } from '../validation/eventValidation'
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
    await addSeats(token, event.id, Number(seats))
    onAdded()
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
        <FormField id="seats" type="number" min="1" step="1" label="Seats to add" value={seats}
          onChange={(e) => setSeats(e.target.value)} error={fieldError} />
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
            Cancel
          </button>
          <SubmitButton submitting={submitting} busyLabel="Adding…">
            Add seats
          </SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
