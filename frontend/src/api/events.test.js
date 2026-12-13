import { afterEach, beforeEach, vi } from 'vitest'
import { ApiError } from './client'
import { addSeats, createEvent, deleteEvent, listEvents, updateEvent } from './events'
import { makeEvent } from '../test/fixtures'

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

const eventPayload = {
  event_code: 'ROCK-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  starts_at: '2030-06-15T18:00:00.000Z',
  ticket_price: 100,
}

describe('events API', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  const lastCall = () => {
    const [url, options] = fetchMock.mock.calls[0]
    return { url, options, body: options.body ? JSON.parse(options.body) : undefined }
  }

  it('listEvents gets the upcoming events with the token', async () => {
    const events = [makeEvent()]
    fetchMock.mockResolvedValue(jsonResponse(200, events))

    await expect(listEvents('jwt')).resolves.toEqual(events)

    const { url, options } = lastCall()
    expect(url).toBe('/api/events')
    expect(options.method).toBe('GET')
    expect(options.headers.Authorization).toBe('Bearer jwt')
  })

  it('createEvent posts the event including its seats', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, makeEvent()))

    await createEvent('jwt', { ...eventPayload, seats_available: 80 })

    const { url, options, body } = lastCall()
    expect(url).toBe('/api/events')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer jwt')
    expect(body).toEqual({ ...eventPayload, seats_available: 80 })
  })

  it('updateEvent puts the changes to the event id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, makeEvent({ name: 'Renamed' })))

    const updated = await updateEvent('jwt', 7, { ...eventPayload, name: 'Renamed' })

    const { url, options, body } = lastCall()
    expect(url).toBe('/api/events/7')
    expect(options.method).toBe('PUT')
    expect(body.name).toBe('Renamed')
    expect(updated.name).toBe('Renamed')
  })

  it('deleteEvent sends DELETE and resolves with nothing', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: async () => null })

    await expect(deleteEvent('jwt', 7)).resolves.toBeNull()

    const { url, options } = lastCall()
    expect(url).toBe('/api/events/7')
    expect(options.method).toBe('DELETE')
  })

  it('addSeats posts the number of seats and returns the updated event', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, makeEvent({ seats_available: 100 })))

    const updated = await addSeats('jwt', 7, 50)

    const { url, options, body } = lastCall()
    expect(url).toBe('/api/events/7/add-seats')
    expect(options.method).toBe('POST')
    expect(body).toEqual({ seats: 50 })
    expect(updated.seats_available).toBe(100)
  })

  it('surfaces backend rejections as an ApiError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { detail: 'An event with this event code already exists' }),
    )

    await expect(createEvent('jwt', { ...eventPayload, seats_available: 1 })).rejects.toMatchObject({
      status: 409,
      message: 'An event with this event code already exists',
    })
    await expect(deleteEvent('jwt', 1)).rejects.toBeInstanceOf(ApiError)
  })
})
