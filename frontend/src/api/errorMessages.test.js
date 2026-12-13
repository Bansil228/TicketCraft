import { afterEach, beforeEach, vi } from 'vitest'
import { request } from './client'

const failWith = (detail, status = 422) => ({ ok: false, status, json: async () => ({ detail }) })

describe('request: validation error messages', () => {
  let fetchMock
  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  const messageFor = async (detail) => {
    fetchMock.mockResolvedValue(failWith(detail))
    return request('/api/x').catch((error) => error.message)
  }

  it('names the field the server complained about', async () => {
    expect(
      await messageFor([{ loc: ['body', 'ticket_price'], msg: 'Input should be greater than or equal to 0' }]),
    ).toBe('Ticket price: Input should be greater than or equal to 0')
  })

  it('also names fields reported from the query string', async () => {
    expect(await messageFor([{ loc: ['query', 'min_price'], msg: 'Input should be a valid decimal' }])).toBe(
      'Min price: Input should be a valid decimal',
    )
  })

  it('joins several problems, each with its own field', async () => {
    expect(
      await messageFor([
        { loc: ['body', 'name'], msg: 'Field required' },
        { loc: ['body', 'venue'], msg: 'Field required' },
      ]),
    ).toBe('Name: Field required. Venue: Field required')
  })

  it('adds no prefix when the problem is not about one field', async () => {
    expect(await messageFor([{ loc: ['body'], msg: 'Value error, min_price must not be above max_price' }])).toBe(
      'Value error, min_price must not be above max_price',
    )
    expect(await messageFor([{ msg: 'Something is off' }])).toBe('Something is off')
  })

  it('leaves plain string errors untouched', async () => {
    expect(await messageFor('This event is sold out')).toBe('This event is sold out')
  })
})
