import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import * as bookingsApi from '../api/bookings'
import * as eventsApi from '../api/events'
import { makeBooking, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')
vi.mock('../api/bookings')

const rockBooking = makeBooking({ id: 1, tickets: 2, total_price: 200 })
const jazzBooking = makeBooking({
  id: 2,
  tickets: 1,
  total_price: 45,
  event: { id: 2, event_code: 'JAZZ-007', name: 'Jazz Evening', venue: 'Blue Hall', category: 'theatre', starts_at: '2030-07-01T19:00:00Z' },
})
const cancelledBooking = makeBooking({ id: 3, status: 'cancelled', can_cancel: false })
const startedBooking = makeBooking({ id: 4, can_cancel: false })

const openMyBookings = async (bookings = [rockBooking, jazzBooking]) => {
  loginAs(regularUser)
  bookingsApi.listMyBookings.mockResolvedValue(bookings)
  const user = userEvent.setup()
  renderApp('/bookings')
  await screen.findByRole('heading', { name: /my bookings/i })
  return user
}

const cardFor = async (eventName) => (await screen.findByRole('heading', { name: eventName })).closest('article')

describe('navigation', () => {
  it('the header links to My Bookings', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    bookingsApi.listMyBookings.mockResolvedValue([])
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('link', { name: /my bookings/i }))

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument()
  })

  it('is only for logged-in users', () => {
    renderApp('/bookings')
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })
})

describe('My Bookings list', () => {
  it('loads the bookings with the session token', async () => {
    await openMyBookings()

    expect(bookingsApi.listMyBookings).toHaveBeenCalledWith(TEST_TOKEN)
  })

  it('shows each booking with its event, tickets, total and status', async () => {
    await openMyBookings()

    const rock = await cardFor('Rock Night')
    expect(within(rock).getByText('City Arena')).toBeInTheDocument()
    expect(within(rock).getByText(/2 tickets/i)).toBeInTheDocument()
    expect(within(rock).getByText(/₹200\.00/)).toBeInTheDocument()
    expect(within(rock).getByText('Confirmed')).toBeInTheDocument()

    const jazz = await cardFor('Jazz Evening')
    expect(within(jazz).getByText(/1 ticket$/i)).toBeInTheDocument()
    expect(within(jazz).getByText(/₹45\.00/)).toBeInTheDocument()
  })

  it('shows an empty state with a link to browse events', async () => {
    await openMyBookings([])

    expect(await screen.findByText(/you have no bookings yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/')
  })

  it('shows an error when the bookings cannot be loaded', async () => {
    loginAs(regularUser)
    bookingsApi.listMyBookings.mockRejectedValue(new ApiError('Could not reach the server.', 0))
    renderApp('/bookings')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
  })
})

describe('Cancel button', () => {
  it('is offered only on bookings that can still be cancelled', async () => {
    await openMyBookings([rockBooking, cancelledBooking, startedBooking])

    const buttons = await screen.findAllByRole('button', { name: /^cancel booking/i })
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAccessibleName(/cancel booking for rock night/i)
  })

  it('marks cancelled bookings as cancelled', async () => {
    await openMyBookings([cancelledBooking])

    const card = await cardFor('Rock Night')
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
  })

  it('asks for confirmation first, then cancels and refreshes the list', async () => {
    const user = await openMyBookings([rockBooking])
    bookingsApi.cancelBooking.mockResolvedValue({ ...rockBooking, status: 'cancelled', can_cancel: false })
    bookingsApi.listMyBookings.mockResolvedValueOnce([{ ...rockBooking, status: 'cancelled', can_cancel: false }])

    await user.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(/rock night/i)
    expect(bookingsApi.cancelBooking).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: /yes, cancel booking/i }))

    expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(TEST_TOKEN, 1)
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancel booking for rock night/i })).not.toBeInTheDocument()
  })

  it('keeps the booking when the user changes their mind', async () => {
    const user = await openMyBookings([rockBooking])

    await user.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /keep booking/i }))

    expect(bookingsApi.cancelBooking).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the reason when the server refuses, such as the event having started', async () => {
    const user = await openMyBookings([rockBooking])
    bookingsApi.cancelBooking.mockRejectedValue(
      new ApiError("This booking can't be cancelled because the event has started", 409),
    )

    await user.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /yes, cancel booking/i }))

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('event has started')
  })
})
