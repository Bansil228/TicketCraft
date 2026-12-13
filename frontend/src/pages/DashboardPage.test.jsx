import { screen, within } from '@testing-library/react'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import * as eventsApi from '../api/events'
import { adminUser, makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')

describe('DashboardPage', () => {
  it('greets the logged-in user in the header', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    renderApp('/')

    expect(await screen.findByText('Ann Lee')).toBeInTheDocument()
  })

  it('loads the upcoming events with the session token', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    renderApp('/')

    await screen.findByText(/no upcoming events/i)
    expect(eventsApi.listEvents).toHaveBeenCalledWith(TEST_TOKEN)
  })

  it('shows each event with its venue, category, price and seats left', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([
      makeEvent({ id: 1, name: 'Rock Night', venue: 'City Arena', category: 'concert', ticket_price: 100, seats_available: 50 }),
      makeEvent({ id: 2, name: 'Tech Summit', venue: 'Expo Hall', category: 'conference', ticket_price: 249.5, seats_available: 1 }),
    ])
    renderApp('/')

    const rock = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')
    expect(within(rock).getByText('City Arena')).toBeInTheDocument()
    expect(within(rock).getByText('Concert')).toBeInTheDocument()
    expect(within(rock).getByText(/100\.00/)).toBeInTheDocument()
    expect(within(rock).getByText(/50 seats left/i)).toBeInTheDocument()

    const summit = screen.getByRole('heading', { name: 'Tech Summit' }).closest('article')
    expect(within(summit).getByText(/249\.50/)).toBeInTheDocument()
    expect(within(summit).getByText(/1 seat left/i)).toBeInTheDocument()
  })

  it('marks an event with no seats as sold out', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([makeEvent({ seats_available: 0 })])
    renderApp('/')

    const card = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')
    expect(within(card).getByText(/sold out/i)).toBeInTheDocument()
  })

  it('shows an empty state when there are no upcoming events', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    renderApp('/')

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument()
  })

  it('shows an error message when the events cannot be loaded', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockRejectedValue(new ApiError('Could not reach the server.', 0))
    renderApp('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
  })

  it('shows an Admin link only to admins', async () => {
    loginAs(adminUser)
    eventsApi.listEvents.mockResolvedValue([])
    renderApp('/')

    expect(await screen.findByRole('link', { name: /admin/i })).toHaveAttribute('href', '/admin')
  })

  it('hides the Admin link from regular users', async () => {
    loginAs(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
    renderApp('/')

    await screen.findByText('Ann Lee')
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument()
  })
})

