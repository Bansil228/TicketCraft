import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import * as bookingsApi from '../api/bookings'
import * as eventsApi from '../api/events'
import { makeBooking, makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')
vi.mock('../api/bookings')

const rock = makeEvent({ id: 1, name: 'Rock Night', ticket_price: 100, seats_available: 50 })
const soldOut = makeEvent({ id: 2, name: 'Sold Out Show', seats_available: 0 })
const started = makeEvent({ id: 3, name: 'Old Gig', starts_at: '2001-01-01T10:00:00Z' })
const lastSeats = makeEvent({ id: 4, name: 'Almost Full', seats_available: 3 })

const openDashboard = async (events = [rock]) => {
  loginAs(regularUser)
  eventsApi.listEvents.mockResolvedValue(events)
  const user = userEvent.setup()
  renderApp('/')
  await screen.findByRole('heading', { name: events[0].name })
  return user
}

const openBookingDialog = async (user, name = 'Rock Night') => {
  await user.click(screen.getByRole('button', { name: new RegExp(`^book ${name}$`, 'i') }))
  return screen.getByRole('dialog')
}

const setTickets = async (user, dialog, count) => {
  const input = within(dialog).getByLabelText(/number of tickets/i)
  await user.clear(input)
  await user.type(input, String(count))
}

const confirm = (user, dialog) => user.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

describe('Book button', () => {
  it('appears on every event card', async () => {
    await openDashboard([rock, lastSeats])

    expect(screen.getByRole('button', { name: /^book rock night$/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^book almost full$/i })).toBeEnabled()
  })

  it('is disabled when the event is sold out', async () => {
    await openDashboard([soldOut])

    expect(screen.getByRole('button', { name: /^book sold out show$/i })).toBeDisabled()
  })

  it('is disabled when the event has already started', async () => {
    await openDashboard([started])

    expect(screen.getByRole('button', { name: /^book old gig$/i })).toBeDisabled()
    expect(screen.getByText(/already started/i)).toBeInTheDocument()
  })

  it('does not open a dialog when disabled', async () => {
    const user = await openDashboard([soldOut])

    await user.click(screen.getByRole('button', { name: /^book sold out show$/i }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Booking dialog', () => {
  it('opens for the chosen event, starting at one ticket', async () => {
    const user = await openDashboard()

    const dialog = await openBookingDialog(user)

    expect(within(dialog).getByRole('heading', { name: /book rock night/i })).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/number of tickets/i)).toHaveValue(1)
    expect(within(dialog).getByText(/per ticket/i)).toHaveTextContent('₹100.00')
    expect(within(dialog).getByText(/total/i)).toHaveTextContent('₹100.00')
  })

  it('updates the total price as the ticket count changes', async () => {
    const user = await openDashboard()
    const dialog = await openBookingDialog(user)

    await setTickets(user, dialog, 3)

    expect(within(dialog).getByText(/total/i)).toHaveTextContent('₹300.00')
  })

  it('closes without booking when cancelled', async () => {
    const user = await openDashboard()
    const dialog = await openBookingDialog(user)

    await user.click(within(dialog).getByRole('button', { name: /cancel/i }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bookingsApi.bookEvent).not.toHaveBeenCalled()
  })

  it('books the chosen number of tickets, then confirms and refreshes the seats', async () => {
    const user = await openDashboard()
    bookingsApi.bookEvent.mockResolvedValue(makeBooking({ tickets: 2 }))
    eventsApi.listEvents.mockResolvedValueOnce([{ ...rock, seats_available: 48 }]) // the refresh
    const dialog = await openBookingDialog(user)

    await setTickets(user, dialog, 2)
    await confirm(user, dialog)

    expect(bookingsApi.bookEvent).toHaveBeenCalledWith(TEST_TOKEN, 1, 2)
    expect(await screen.findByText(/booked 2 tickets for rock night/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view my bookings/i })).toHaveAttribute('href', '/bookings')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByText(/48 seats left/i)).toBeInTheDocument()
  })

  it('uses the singular when one ticket is booked', async () => {
    const user = await openDashboard()
    bookingsApi.bookEvent.mockResolvedValue(makeBooking({ tickets: 1 }))
    const dialog = await openBookingDialog(user)

    await confirm(user, dialog)

    expect(await screen.findByText(/booked 1 ticket for rock night/i)).toBeInTheDocument()
  })

  it.each(['0', '-2', '1.5'])('rejects %s tickets without calling the API', async (count) => {
    const user = await openDashboard()
    const dialog = await openBookingDialog(user)

    await setTickets(user, dialog, count)
    await confirm(user, dialog)

    expect(within(dialog).getByText(/whole number of at least 1/i)).toBeInTheDocument()
    expect(bookingsApi.bookEvent).not.toHaveBeenCalled()
  })

  it('rejects more tickets than there are seats without calling the API', async () => {
    const user = await openDashboard([lastSeats])
    const dialog = await openBookingDialog(user, 'Almost Full')

    await setTickets(user, dialog, 4)
    await confirm(user, dialog)

    expect(within(dialog).getByText(/only 3 seats available/i)).toBeInTheDocument()
    expect(bookingsApi.bookEvent).not.toHaveBeenCalled()
  })

  it('stays open and shows the reason when the server refuses the booking', async () => {
    const user = await openDashboard()
    bookingsApi.bookEvent.mockRejectedValue(new ApiError('Only 1 seat available', 409))
    const dialog = await openBookingDialog(user)

    await confirm(user, dialog)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only 1 seat available')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('disables the confirm button while the booking is in flight', async () => {
    const user = await openDashboard()
    bookingsApi.bookEvent.mockReturnValue(new Promise(() => {})) // never resolves
    const dialog = await openBookingDialog(user)

    await confirm(user, dialog)

    expect(within(dialog).getByRole('button', { name: /booking/i })).toBeDisabled()
  })
})
