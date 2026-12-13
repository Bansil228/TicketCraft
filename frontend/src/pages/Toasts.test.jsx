import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import * as authApi from '../api/auth'
import * as bookingsApi from '../api/bookings'
import * as eventsApi from '../api/events'
import { adminUser, makeBooking, makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')
vi.mock('../api/bookings')

describe('toast notifications for user actions', () => {
  it('welcomes the user by name after logging in', async () => {
    authApi.login.mockResolvedValue('jwt-1')
    authApi.getCurrentUser.mockResolvedValue(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    const user = userEvent.setup()
    renderApp('/login')

    await user.type(screen.getByLabelText(/email/i), 'ann@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByText(/welcome back, ann lee/i)).toBeInTheDocument()
  })

  it('confirms logging out', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: /log out/i }))

    expect(await screen.findByText(/you have been logged out/i)).toBeInTheDocument()
  })

  it('confirms a cancelled booking', async () => {
    const booking = makeBooking({ id: 1 })
    loginAs(regularUser)
    bookingsApi.listMyBookings.mockResolvedValue([booking])
    bookingsApi.cancelBooking.mockResolvedValue({ ...booking, status: 'cancelled', can_cancel: false })
    const user = userEvent.setup()
    renderApp('/bookings')

    await user.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /yes, cancel booking/i }))

    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument()
  })

  it('confirms a deleted event by name', async () => {
    loginAs(adminUser)
    eventsApi.listEvents.mockResolvedValue([makeEvent({ id: 1, name: 'Rock Night' })])
    eventsApi.deleteEvent.mockResolvedValue(null)
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: /delete rock night/i }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^delete$/i }))

    expect(await screen.findByText('Rock Night was deleted')).toBeInTheDocument()
  })

  it('confirms newly added seats', async () => {
    loginAs(adminUser)
    const rock = makeEvent({ id: 1, name: 'Rock Night' })
    eventsApi.listEvents.mockResolvedValue([rock])
    eventsApi.addSeats.mockResolvedValue({ ...rock, seats_available: 60 })
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: /add seats to rock night/i }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByRole('spinbutton'), '10')
    await user.click(within(dialog).getByRole('button', { name: /add seats/i }))

    expect(await screen.findByText('Added 10 seats to Rock Night')).toBeInTheDocument()
  })
})
