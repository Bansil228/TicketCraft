import { afterEach, beforeEach, vi } from 'vitest'
import { bookEvent, cancelBooking, listMyBookings } from './bookings'
import { makeBooking } from '../test/fixtures'

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

describe('bookings API', () => {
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

  it('bookEvent posts the number of tickets to the event and returns the booking', async () => {
    const booking = makeBooking({ tickets: 3 })
    fetchMock.mockResolvedValue(jsonResponse(201, booking))

    await expect(bookEvent('jwt', 7, 3)).resolves.toEqual(booking)

    const { url, options, body } = lastCall()
    expect(url).toBe('/api/events/7/book')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer jwt')
    expect(body).toEqual({ tickets: 3 })
  })

  it('listMyBookings gets the logged-in users bookings', async () => {
    const bookings = [makeBooking()]
    fetchMock.mockResolvedValue(jsonResponse(200, bookings))

    await expect(listMyBookings('jwt')).resolves.toEqual(bookings)

    const { url, options } = lastCall()
    expect(url).toBe('/api/bookings/me')
    expect(options.method).toBe('GET')
    expect(options.headers.Authorization).toBe('Bearer jwt')
  })

  it('cancelBooking posts to the cancel URL and returns the updated booking', async () => {
    const cancelled = makeBooking({ status: 'cancelled', can_cancel: false })
    fetchMock.mockResolvedValue(jsonResponse(200, cancelled))

    await expect(cancelBooking('jwt', 5)).resolves.toEqual(cancelled)

    const { url, options } = lastCall()
    expect(url).toBe('/api/bookings/5/cancel')
    expect(options.method).toBe('POST')
  })

  it('surfaces backend rejections such as a sold out event', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { detail: 'This event is sold out' }))

    await expect(bookEvent('jwt', 7, 1)).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'This event is sold out',
    })
  })
})
