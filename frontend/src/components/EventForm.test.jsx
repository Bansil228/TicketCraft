import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ApiError } from '../api/client'
import { makeEvent } from '../test/fixtures'
import EventForm from './EventForm'

// <input type="datetime-local"> works in the user's local time; the API wants a UTC instant.
const FUTURE_LOCAL = '2030-01-15T19:30'
const FUTURE_ISO = new Date(FUTURE_LOCAL).toISOString()

const setup = (props = {}) => {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  const onCancel = vi.fn()
  render(<EventForm onSubmit={onSubmit} onCancel={onCancel} {...props} />)
  return { onSubmit, onCancel }
}

const fillCreateForm = async (user, overrides = {}) => {
  const values = {
    code: 'ROCK-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    startsAt: FUTURE_LOCAL,
    price: '99.5',
    seats: '80',
    ...overrides,
  }
  if (values.code) await user.type(screen.getByLabelText(/event code/i), values.code)
  if (values.name) await user.type(screen.getByLabelText(/^name$/i), values.name)
  if (values.venue) await user.type(screen.getByLabelText(/venue/i), values.venue)
  await user.selectOptions(screen.getByLabelText(/category/i), values.category)
  if (values.startsAt) fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: values.startsAt } })
  if (values.price) await user.type(screen.getByLabelText(/ticket price/i), values.price)
  if (values.seats) await user.type(screen.getByLabelText(/seats available/i), values.seats)
  await user.click(screen.getByRole('button', { name: /create event/i }))
}

describe('EventForm (create)', () => {
  it('offers every field and the four categories', () => {
    setup()
    for (const label of [/event code/i, /^name$/i, /venue/i, /category/i, /date and time/i, /ticket price/i, /seats available/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    const options = screen.getAllByRole('option').map((option) => option.value)
    expect(options).toEqual(['concert', 'conference', 'sports', 'theatre'])
  })

  it('submits the values in the shape the API expects', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()

    await fillCreateForm(user, { category: 'theatre' })

    expect(onSubmit).toHaveBeenCalledWith({
      event_code: 'ROCK-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'theatre',
      starts_at: FUTURE_ISO,
      ticket_price: 99.5,
      seats_available: 80,
    })
  })

  it('requires every field', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()

    await user.click(screen.getByRole('button', { name: /create event/i }))

    for (const message of [/event code is required/i, /name is required/i, /venue is required/i, /date and time is required/i, /ticket price is required/i, /seats available is required/i]) {
      expect(screen.getByText(message)).toBeInTheDocument()
    }
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a negative price and a fractional seat count', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()

    await fillCreateForm(user, { price: '-5', seats: '2.5' })

    expect(screen.getByText(/price must be 0 or more/i)).toBeInTheDocument()
    expect(screen.getByText(/seats must be a whole number/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a start time in the past', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()

    await fillCreateForm(user, { startsAt: '2001-01-01T10:00' })

    expect(screen.getByText(/must be in the future/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the error when saving fails, such as a duplicate event code', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()
    onSubmit.mockRejectedValue(new ApiError('An event with this event code already exists', 409))

    await fillCreateForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with this event code already exists')
  })

  it('calls onCancel from the Cancel button', async () => {
    const user = userEvent.setup()
    const { onCancel } = setup()

    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onCancel).toHaveBeenCalled()
  })
})

describe('EventForm (edit)', () => {
  const event = makeEvent({ id: 3, event_code: 'JAZZ-7', name: 'Jazz Evening', venue: 'Blue Hall', category: 'theatre', ticket_price: 45, starts_at: '2030-01-15T14:00:00Z' })

  it('is prefilled with the event and has no seats field', () => {
    setup({ event })

    expect(screen.getByLabelText(/event code/i)).toHaveValue('JAZZ-7')
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Jazz Evening')
    expect(screen.getByLabelText(/venue/i)).toHaveValue('Blue Hall')
    expect(screen.getByLabelText(/category/i)).toHaveValue('theatre')
    expect(screen.getByLabelText(/ticket price/i)).toHaveValue(45)
    expect(screen.queryByLabelText(/seats available/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
  })

  it('shows the start time in local time', () => {
    setup({ event })

    const start = new Date(event.starts_at)
    const pad = (n) => String(n).padStart(2, '0')
    const expected = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}T${pad(start.getHours())}:${pad(start.getMinutes())}`
    expect(screen.getByLabelText(/date and time/i)).toHaveValue(expected)
  })

  it('submits the edited fields without seats_available', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup({ event })

    const name = screen.getByLabelText(/^name$/i)
    await user.clear(name)
    await user.type(name, 'Jazz Late Show')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(onSubmit).toHaveBeenCalledWith({
      event_code: 'JAZZ-7',
      name: 'Jazz Late Show',
      venue: 'Blue Hall',
      category: 'theatre',
      starts_at: event.starts_at.replace('Z', '.000Z'),
      ticket_price: 45,
    })
  })
})
