import { useState } from 'react'
import { createEvent, updateEvent } from '../api/events'
import AddSeatsDialog from '../components/AddSeatsDialog'
import Button from '../components/Button'
import ConfirmDeleteDialog from '../components/ConfirmDeleteDialog'
import EmptyState from '../components/EmptyState'
import EventForm from '../components/EventForm'
import FormError from '../components/FormError'
import Modal from '../components/Modal'
import PageLoader from '../components/PageLoader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useEvents } from '../hooks/useEvents'
import { categoryLabel, formatDateTime, formatPrice, plural } from '../lib/format'

const actionButton = 'rounded-lg px-2.5 py-1.5 text-sm font-semibold transition'

/** Admin console: every event with create, edit, delete and add-seats actions. */
export default function AdminPage() {
  const { token } = useAuth()
  const { notify } = useToast()
  const { events, error, loading, reload } = useEvents()
  // The open dialog: { type: 'create' | 'edit' | 'delete' | 'seats', event? }, or null.
  const [dialog, setDialog] = useState(null)

  const close = () => setDialog(null)
  // After any successful change: confirm it, close the dialog and refetch so the table shows the truth.
  const finish = (message) => {
    notify(message)
    close()
    reload()
  }

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create events, update their details and manage seats.</p>
        </div>
        <Button onClick={() => setDialog({ type: 'create' })} className="px-5">
          New event
        </Button>
      </div>

      <FormError message={error} />
      {loading && <PageLoader label="Loading events…" skeleton="rows" />}
      {events?.length === 0 && <EmptyState>No events yet. Create the first one!</EmptyState>}
      {events?.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface shadow-sm">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {['Code', 'Name', 'Category', 'Venue', 'Starts', 'Price', 'Seats', 'Actions'].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neon/15">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{event.event_code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{event.name}</td>
                  <td className="px-4 py-3">{categoryLabel(event.category)}</td>
                  <td className="px-4 py-3">{event.venue}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(event.starts_at)}</td>
                  <td className="px-4 py-3">{formatPrice(event.ticket_price)}</td>
                  <td className="px-4 py-3 font-semibold">{event.seats_available}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button type="button" aria-label={`Edit ${event.name}`} onClick={() => setDialog({ type: 'edit', event })} className={`${actionButton} text-brand-600 hover:bg-brand-50`}>
                      Edit
                    </button>
                    <button type="button" aria-label={`Add seats to ${event.name}`} onClick={() => setDialog({ type: 'seats', event })} className={`${actionButton} text-emerald-400 hover:bg-emerald-400/10`}>
                      + Seats
                    </button>
                    <button type="button" aria-label={`Delete ${event.name}`} onClick={() => setDialog({ type: 'delete', event })} className={`${actionButton} text-red-400 hover:bg-red-500/100/10`}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.type === 'create' && (
        <Modal title="New event" onClose={close}>
          <EventForm onCancel={close} onSubmit={async (payload) => { const created = await createEvent(token, payload); finish(`${created?.name ?? payload.name} was created`) }} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Edit event" onClose={close}>
          <EventForm event={dialog.event} onCancel={close} onSubmit={async (payload) => { await updateEvent(token, dialog.event.id, payload); finish(`${payload.name} was updated`) }} />
        </Modal>
      )}
      {dialog?.type === 'delete' && <ConfirmDeleteDialog event={dialog.event} onDeleted={() => finish(`${dialog.event.name} was deleted`)} onClose={close} />}
      {dialog?.type === 'seats' && <AddSeatsDialog event={dialog.event} onAdded={(count) => finish(`Added ${plural(count, 'seat')} to ${dialog.event.name}`)} onClose={close} />}
    </>
  )
}
