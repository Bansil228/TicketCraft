import { deleteEvent } from '../api/events'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import FormError from './FormError'
import Modal from './Modal'

/** Asks before deleting an event. Server refusals (such as existing bookings) are shown inline. */
export default function ConfirmDeleteDialog({ event, onDeleted, onClose }) {
  const { token } = useAuth()
  const { submit, submitting, error } = useFormSubmit(async () => {
    await deleteEvent(token, event.id)
    onDeleted()
  })

  return (
    <Modal title="Delete event?" onClose={onClose}>
      <div className="space-y-4">
        <FormError message={error} />
        <p className="text-slate-600">
          <strong>{event.name}</strong> will be removed permanently. This can't be undone.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => submit()}
            disabled={submitting}
            className="rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
    </Modal>
  )
}
