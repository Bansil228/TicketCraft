import { deleteEvent } from '../api/events'
import { useAuth } from '../context/AuthContext'
import { useFormSubmit } from '../hooks/useFormSubmit'
import Button from './Button'
import DialogActions from './DialogActions'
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
        <DialogActions>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => submit()} disabled={submitting}>
            Delete
          </Button>
        </DialogActions>
      </div>
    </Modal>
  )
}
