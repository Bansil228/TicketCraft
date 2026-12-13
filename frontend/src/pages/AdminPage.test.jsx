import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import * as eventsApi from '../api/events'
import { adminUser, makeEvent } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')

const rock = makeEvent({ id: 1, name: 'Rock Night', event_code: 'ROCK-001' })
const jazz = makeEvent({ id: 2, name: 'Jazz Evening', event_code: 'JAZZ-007', category: 'theatre', seats_available: 20 })

const openAdminPage = async (events = [rock, jazz]) => {
  loginAs(adminUser)
  eventsApi.listEvents.mockResolvedValue(events)
  const user = userEvent.setup()
  renderApp('/admin')
  await screen.findByRole('heading', { name: /manage events/i })
  return user
}

const rowFor = (name) => screen.getByRole('row', { name: new RegExp(name, 'i') })

describe('AdminPage', () => {
  it('lists every event with its code, venue and seats', async () => {
    await openAdminPage()

    const row = await within(await screen.findByRole('table')).findByRole('row', { name: /rock night/i })
    expect(within(row).getByText('ROCK-001')).toBeInTheDocument()
    expect(within(row).getByText('City Arena')).toBeInTheDocument()
    expect(within(row).getByText('50')).toBeInTheDocument()
    expect(eventsApi.listEvents).toHaveBeenCalledWith(TEST_TOKEN)
  })

  it('shows a message when the events cannot be loaded', async () => {
    loginAs(adminUser)
    eventsApi.listEvents.mockRejectedValue(new ApiError('Could not reach the server.', 0))
    renderApp('/admin')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
  })

  describe('creating an event', () => {
    const fillAndSave = async (user) => {
      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(/event code/i), 'NEW-001')
      await user.type(within(dialog).getByLabelText(/^name$/i), 'Fresh Fest')
      await user.type(within(dialog).getByLabelText(/venue/i), 'Park')
      fireEvent.change(within(dialog).getByLabelText(/date and time/i), { target: { value: '2030-01-15T19:30' } })
      await user.type(within(dialog).getByLabelText(/ticket price/i), '25')
      await user.type(within(dialog).getByLabelText(/seats available/i), '200')
      await user.click(within(dialog).getByRole('button', { name: /create event/i }))
    }

    it('creates the event, closes the form and refreshes the list', async () => {
      const user = await openAdminPage([rock])
      const created = makeEvent({ id: 9, name: 'Fresh Fest', event_code: 'NEW-001' })
      eventsApi.createEvent.mockResolvedValue(created)
      eventsApi.listEvents.mockResolvedValueOnce([rock, created]) // the refresh after saving

      await user.click(screen.getByRole('button', { name: /new event/i }))
      await fillAndSave(user)

      expect(eventsApi.createEvent).toHaveBeenCalledWith(TEST_TOKEN, {
        event_code: 'NEW-001',
        name: 'Fresh Fest',
        venue: 'Park',
        category: 'concert',
        starts_at: new Date('2030-01-15T19:30').toISOString(),
        ticket_price: 25,
        seats_available: 200,
      })
      expect(await screen.findByText('Fresh Fest')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('keeps the form open and shows the error when the code already exists', async () => {
      const user = await openAdminPage([rock])
      eventsApi.createEvent.mockRejectedValue(new ApiError('An event with this event code already exists', 409))

      await user.click(screen.getByRole('button', { name: /new event/i }))
      await fillAndSave(user)

      expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('already exists')
    })
  })

  describe('updating an event', () => {
    it('opens the form prefilled, saves the change and refreshes the list', async () => {
      const user = await openAdminPage()
      const renamed = { ...jazz, name: 'Jazz Late Show' }
      eventsApi.updateEvent.mockResolvedValue(renamed)
      eventsApi.listEvents.mockResolvedValueOnce([rock, renamed]) // the refresh after saving

      await user.click(await screen.findByRole('button', { name: /edit jazz evening/i }))
      const dialog = screen.getByRole('dialog')
      const name = within(dialog).getByLabelText(/^name$/i)
      expect(name).toHaveValue('Jazz Evening')
      await user.clear(name)
      await user.type(name, 'Jazz Late Show')
      await user.click(within(dialog).getByRole('button', { name: /save changes/i }))

      expect(eventsApi.updateEvent).toHaveBeenCalledWith(
        TEST_TOKEN,
        2,
        expect.objectContaining({ name: 'Jazz Late Show', event_code: 'JAZZ-007' }),
      )
      expect(await screen.findByText('Jazz Late Show')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('deleting an event', () => {
    it('asks for confirmation, deletes and removes the event from the list', async () => {
      const user = await openAdminPage()
      eventsApi.deleteEvent.mockResolvedValue(null)
      eventsApi.listEvents.mockResolvedValueOnce([jazz]) // the refresh after deleting

      await user.click(await screen.findByRole('button', { name: /delete rock night/i }))
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveTextContent(/rock night/i)
      expect(eventsApi.deleteEvent).not.toHaveBeenCalled()
      await user.click(within(dialog).getByRole('button', { name: /^delete$/i }))

      expect(eventsApi.deleteEvent).toHaveBeenCalledWith(TEST_TOKEN, 1)
      await screen.findByRole('row', { name: /jazz evening/i })
      expect(screen.queryByRole('row', { name: /rock night/i })).not.toBeInTheDocument()
    })

    it('does nothing when the confirmation is cancelled', async () => {
      const user = await openAdminPage()

      await user.click(await screen.findByRole('button', { name: /delete rock night/i }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cancel/i }))

      expect(eventsApi.deleteEvent).not.toHaveBeenCalled()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(rowFor('rock night')).toBeInTheDocument()
    })

    it('shows the reason when the event cannot be deleted', async () => {
      const user = await openAdminPage()
      eventsApi.deleteEvent.mockRejectedValue(new ApiError('This event has bookings and cannot be deleted', 409))

      await user.click(await screen.findByRole('button', { name: /delete rock night/i }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^delete$/i }))

      expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('has bookings')
    })
  })

  describe('adding seats', () => {
    it('adds the seats and shows the new total', async () => {
      const user = await openAdminPage()
      const bigger = { ...rock, seats_available: 100 }
      eventsApi.addSeats.mockResolvedValue(bigger)
      eventsApi.listEvents.mockResolvedValueOnce([bigger, jazz]) // the refresh after adding seats

      await user.click(await screen.findByRole('button', { name: /add seats to rock night/i }))
      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(/seats to add/i), '50')
      await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }))

      expect(eventsApi.addSeats).toHaveBeenCalledWith(TEST_TOKEN, 1, 50)
      expect(await within(await screen.findByRole('row', { name: /rock night/i })).findByText('100')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('requires a whole number of at least 1', async () => {
      const user = await openAdminPage()

      await user.click(await screen.findByRole('button', { name: /add seats to rock night/i }))
      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(/seats to add/i), '0')
      await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }))

      expect(within(dialog).getByText(/whole number of at least 1/i)).toBeInTheDocument()
      expect(eventsApi.addSeats).not.toHaveBeenCalled()
    })

    it('shows the server error, such as exceeding the maximum seats', async () => {
      const user = await openAdminPage()
      eventsApi.addSeats.mockRejectedValue(new ApiError('Too many seats: the total would exceed the maximum', 409))

      await user.click(await screen.findByRole('button', { name: /add seats to rock night/i }))
      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(/seats to add/i), '999999')
      await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }))

      expect(await within(dialog).findByRole('alert')).toHaveTextContent('Too many seats')
    })
  })
})
