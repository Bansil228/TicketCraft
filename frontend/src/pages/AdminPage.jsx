import { useState } from 'react'
import { createEvent, updateEvent } from '../api/events'
import AddSeatsDialog from '../components/AddSeatsDialog'
import ConfirmDeleteDialog from '../components/ConfirmDeleteDialog'
import EventForm from '../components/EventForm'
import FormError from '../components/FormError'
import Modal from '../components/Modal'
import PageLoader from '../components/PageLoader'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../hooks/useEvents'
import { categoryLabel, formatDateTime, formatPrice } from '../lib/format'

const actionButton = 'rounded-lg px-2.5 py-1.5 text-sm font-semibold transition'

/** Admin console: every event with create, edit, delete and add-seats actions. */
export default function AdminPage() {
  const { token } = useAuth()
  const { events, error, loading, reload } = useEvents()
  // The open dialog: { type: 'create' | 'edit' | 'delete' | 'seats', event? }, or null.
  const [dialog, setDialog] = useState(null)

  const close = () => setDialog(null)
  // After any successful change: close the dialog and refetch so the table shows the truth.
  const finish = () => {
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
        <button
          type="button"
          onClick={() => setDialog({ type: 'create' })}
          className="rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-5 py-3 font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:from-brand-700 hover:to-purple-700"
        >
          New event
        </button>
      </div>

      <FormError message={error} />
      {loading && <PageLoader label="Loading events…" />}
      {events?.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No events yet. Create the first one!
        </p>
      )}
      {events?.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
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
            <tbody className="divide-y divide-slate-100">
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
                    <button type="button" aria-label={`Add seats to ${event.name}`} onClick={() => setDialog({ type: 'seats', event })} className={`${actionButton} text-emerald-600 hover:bg-emerald-50`}>
                      + Seats
                    </button>
                    <button type="button" aria-label={`Delete ${event.name}`} onClick={() => setDialog({ type: 'delete', event })} className={`${actionButton} text-red-600 hover:bg-red-50`}>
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
          <EventForm onCancel={close} onSubmit={async (payload) => { await createEvent(token, payload); finish() }} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Edit event" onClose={close}>
          <EventForm event={dialog.event} onCancel={close} onSubmit={async (payload) => { await updateEvent(token, dialog.event.id, payload); finish() }} />
        </Modal>
      )}
      {dialog?.type === 'delete' && <ConfirmDeleteDialog event={dialog.event} onDeleted={finish} onClose={close} />}
      {dialog?.type === 'seats' && <AddSeatsDialog event={dialog.event} onAdded={finish} onClose={close} />}
    </>
  )
}
