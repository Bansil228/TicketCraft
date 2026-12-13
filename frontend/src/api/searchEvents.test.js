import { afterEach, beforeEach, vi } from 'vitest'
import { searchEvents } from './events'
import { makeEvent } from '../test/fixtures'

describe('searchEvents', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [makeEvent()] })
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  // Splits the requested URL into its path and query parameters.
  const lastRequest = () => {
    const [url, options] = fetchMock.mock.calls[0]
    const parsed = new URL(url, 'http://localhost')
    return { path: parsed.pathname, params: Object.fromEntries(parsed.searchParams), options }
  }

  it('gets /api/events/search with the token and returns the matches', async () => {
    const events = await searchEvents('jwt', { name: 'rock' })

    expect(events).toEqual([makeEvent()])
    const { path, options } = lastRequest()
    expect(path).toBe('/api/events/search')
    expect(options.method).toBe('GET')
    expect(options.headers.Authorization).toBe('Bearer jwt')
  })

  it('sends every filter as a query parameter named like the backend expects', async () => {
    await searchEvents('jwt', {
      name: 'rock night',
      venue: 'City Arena',
      category: 'concert',
      date_from: '2030-06-01',
      date_to: '2030-06-30',
      min_price: '50',
      max_price: '500',
    })

    expect(lastRequest().params).toEqual({
      name: 'rock night',
      venue: 'City Arena',
      category: 'concert',
      date_from: '2030-06-01',
      date_to: '2030-06-30',
      min_price: '50',
      max_price: '500',
    })
  })

  it('leaves out blank and missing filters', async () => {
    await searchEvents('jwt', { name: 'rock', venue: '', category: undefined, min_price: null })

    expect(lastRequest().params).toEqual({ name: 'rock' })
  })

  it('escapes special characters in the search text', async () => {
    await searchEvents('jwt', { name: 'rock & roll 100%' })

    const [url] = fetchMock.mock.calls[0]
    expect(url).not.toContain('rock & roll')
    expect(lastRequest().params.name).toBe('rock & roll 100%')
  })

  it('asks for the plain search URL when there are no filters', async () => {
    await searchEvents('jwt', {})

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search')
  })
})
