import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import * as eventsApi from '../api/events'
import { makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')

const rock = makeEvent({ id: 1, name: 'Rock Night', category: 'concert' })
const jazz = makeEvent({ id: 2, name: 'Jazz Evening', category: 'theatre', ticket_price: 45 })

const openDashboard = async () => {
  loginAs(regularUser)
  eventsApi.listEvents.mockResolvedValue([rock, jazz])
  const user = userEvent.setup()
  renderApp('/')
  await screen.findByRole('heading', { name: 'Rock Night' })
  return user
}

const clickSearch = (user) => user.click(screen.getByRole('button', { name: /^search$/i }))

describe('Dashboard search and filters', () => {
  it('shows the filters above the events', async () => {
    await openDashboard()

    expect(screen.getByLabelText(/event name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^search$/i })).toBeInTheDocument()
  })

  it('lists all upcoming events first, without calling search', async () => {
    await openDashboard()

    expect(eventsApi.searchEvents).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Jazz Evening' })).toBeInTheDocument()
  })

  it('searches with the entered filters and shows only the matches', async () => {
    const user = await openDashboard()
    eventsApi.searchEvents.mockResolvedValue([jazz])

    await user.type(screen.getByLabelText(/event name/i), 'jazz')
    await clickSearch(user)

    expect(eventsApi.searchEvents).toHaveBeenCalledWith(TEST_TOKEN, { name: 'jazz' })
    expect(await screen.findByText(/1 event found/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Jazz Evening' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument()
  })

  it('combines several filters in one search', async () => {
    const user = await openDashboard()
    eventsApi.searchEvents.mockResolvedValue([rock, jazz])

    await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await user.type(screen.getByLabelText(/max price/i), '200')
    await clickSearch(user)

    expect(eventsApi.searchEvents).toHaveBeenCalledWith(TEST_TOKEN, { category: 'concert', max_price: '200' })
    expect(await screen.findByText(/2 events found/i)).toBeInTheDocument()
  })

  it('says so when nothing matches, and offers to clear the filters', async () => {
    const user = await openDashboard()
    eventsApi.searchEvents.mockResolvedValue([])

    await user.type(screen.getByLabelText(/event name/i), 'nothing like this')
    await clickSearch(user)

    expect(await screen.findByText(/no events match your search/i)).toBeInTheDocument()
    expect(screen.queryByText(/no upcoming events/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument()
  })

  it('Clear brings back the full list of upcoming events', async () => {
    const user = await openDashboard()
    eventsApi.searchEvents.mockResolvedValue([jazz])
    await user.type(screen.getByLabelText(/event name/i), 'jazz')
    await clickSearch(user)
    await screen.findByText(/1 event found/i)

    await user.click(screen.getByRole('button', { name: /clear/i }))

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByLabelText(/event name/i)).toHaveValue('')
    expect(screen.queryByText(/event found/i)).not.toBeInTheDocument()
    expect(eventsApi.listEvents).toHaveBeenCalledTimes(2)
  })

  it('shows the error and keeps the filters when the search fails', async () => {
    const user = await openDashboard()
    eventsApi.searchEvents.mockRejectedValue(new ApiError('Could not reach the server.', 0))

    await user.type(screen.getByLabelText(/event name/i), 'jazz')
    await clickSearch(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
    expect(screen.getByLabelText(/event name/i)).toHaveValue('jazz')
  })

  it('does not call the API when the filters are invalid', async () => {
    const user = await openDashboard()

    await user.type(screen.getByLabelText(/min price/i), '500')
    await user.type(screen.getByLabelText(/max price/i), '50')
    await clickSearch(user)

    expect(screen.getByText(/min price must not be above max price/i)).toBeInTheDocument()
    expect(eventsApi.searchEvents).not.toHaveBeenCalled()
  })
})
