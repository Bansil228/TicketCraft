import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import * as eventsApi from '../api/events'
import { makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { loginAs, TEST_TOKEN } from '../test/session'

vi.mock('../api/auth')
vi.mock('../api/events')

// Start time for a wall-clock moment in the machine's own timezone (what the user sees).
const at = (y, m, d, h, min = 0) => new Date(y, m - 1, d, h, min).toISOString()

const inside = makeEvent({ id: 1, name: 'Inside Show', starts_at: at(2030, 6, 15, 12) })
const firstDay = makeEvent({ id: 2, name: 'First Day Show', starts_at: at(2030, 6, 10, 0, 30) })
const lastDay = makeEvent({ id: 3, name: 'Last Day Show', starts_at: at(2030, 6, 20, 23, 30) })
const tooEarly = makeEvent({ id: 4, name: 'Too Early Show', starts_at: at(2030, 6, 9, 23, 30) })
const tooLate = makeEvent({ id: 5, name: 'Too Late Show', starts_at: at(2030, 6, 21, 0, 30) })

const searchByDates = async (serverResults, { from = '2030-06-10', to = '2030-06-20' } = {}) => {
  loginAs(regularUser)
  eventsApi.listEvents.mockResolvedValue([inside])
  eventsApi.searchEvents.mockResolvedValue(serverResults)
  const user = userEvent.setup()
  renderApp('/')
  await screen.findByRole('heading', { name: 'Inside Show' })
  if (from) fireEvent.change(screen.getByLabelText(/from date/i), { target: { value: from } })
  if (to) fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: to } })
  await user.click(screen.getByRole('button', { name: /^search$/i }))
  return user
}

describe('date filters use the user\'s local days', () => {
  it('asks the server for a day more on each side, so no local-day event is missed', async () => {
    await searchByDates([inside])

    expect(eventsApi.searchEvents).toHaveBeenCalledWith(TEST_TOKEN, {
      date_from: '2030-06-09',
      date_to: '2030-06-21',
    })
  })

  it('hides events that fall outside the chosen days in local time', async () => {
    // The server works in UTC days, so it may return events just outside the range.
    await searchByDates([tooEarly, firstDay, inside, lastDay, tooLate])

    expect(await screen.findByText(/3 events found/i)).toBeInTheDocument()
    for (const name of ['First Day Show', 'Inside Show', 'Last Day Show']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(screen.queryByRole('heading', { name: 'Too Early Show' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Too Late Show' })).not.toBeInTheDocument()
  })

  it('shows the "no events match" message when only out-of-range events come back', async () => {
    await searchByDates([tooLate])

    expect(await screen.findByText(/no events match your search/i)).toBeInTheDocument()
  })

  it('handles a search with only an end date', async () => {
    await searchByDates([inside, tooLate], { from: '', to: '2030-06-20' })

    expect(eventsApi.searchEvents).toHaveBeenCalledWith(TEST_TOKEN, { date_to: '2030-06-21' })
    expect(await screen.findByText(/1 event found/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Too Late Show' })).not.toBeInTheDocument()
  })
})
