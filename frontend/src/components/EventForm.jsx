import { useState } from 'react'
import { useFormSubmit } from '../hooks/useFormSubmit'
import { toLocalInputValue } from '../lib/format'
import { validateEvent } from '../validation/eventValidation'
import FormError from './FormError'
import FormField from './FormField'
import SubmitButton from './SubmitButton'

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

const toFormValues = (event) => ({
  event_code: event?.event_code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? CATEGORIES[0],
  starts_at: event ? toLocalInputValue(event.starts_at) : '',
  ticket_price: event ? String(event.ticket_price) : '',
  seats_available: '',
})

/** Converts the form's strings into the payload the API expects. */
function toPayload(values, isEditing) {
  const payload = {
    event_code: values.event_code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    starts_at: new Date(values.starts_at).toISOString(), // local time -> UTC instant
    ticket_price: Number(values.ticket_price),
  }
  if (!isEditing) payload.seats_available = Number(values.seats_available)
  return payload
}

/**
 * Create or edit an event. Pass `event` to edit it (seats are then hidden: the backend
 * only changes them through bookings and add-seats). `onSubmit` receives the API payload
 * and may reject, in which case its message is shown.
 */
export default function EventForm({ event, onSubmit, onCancel }) {
  const isEditing = Boolean(event)
  const { submit, submitting, error } = useFormSubmit(onSubmit)
  const [values, setValues] = useState(() => toFormValues(event))
  const [fieldErrors, setFieldErrors] = useState({})

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value })

  function handleSubmit(e) {
    e.preventDefault()
    const errors = validateEvent(values, { requireSeats: !isEditing })
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) submit(toPayload(values, isEditing))
  }

  const field = (name) => ({ name, value: values[name], onChange: handleChange, error: fieldErrors[name] })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormError message={error} />
      <FormField id="event_code" label="Event code" placeholder="ROCK-001" {...field('event_code')} />
      <FormField id="name" label="Name" placeholder="Rock Night" {...field('name')} />
      <FormField id="venue" label="Venue" placeholder="City Arena" {...field('venue')} />
      <FormField id="category" label="Category" as="select" {...field('category')}>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </option>
        ))}
      </FormField>
      <FormField id="starts_at" type="datetime-local" label="Date and time" {...field('starts_at')} />
      <div className={isEditing ? '' : 'grid gap-4 sm:grid-cols-2'}>
        <FormField id="ticket_price" type="number" min="0" step="0.01" label="Ticket price" {...field('ticket_price')} />
        {!isEditing && (
          <FormField id="seats_available" type="number" min="0" step="1" label="Seats available" {...field('seats_available')} />
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </button>
        <SubmitButton submitting={submitting} busyLabel="Saving…">
          {isEditing ? 'Save changes' : 'Create event'}
        </SubmitButton>
      </div>
    </form>
  )
}
