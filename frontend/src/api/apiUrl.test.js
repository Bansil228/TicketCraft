import { afterEach, beforeEach, vi } from 'vitest'
import { apiUrl, request } from './client'

// In development the Vite proxy forwards /api to the backend, so paths stay relative.
// In production the frontend (Vercel) and backend (Render) live on different hosts, so the
// backend's address comes from VITE_API_BASE_URL.

describe('apiUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('keeps paths relative when no base URL is configured', () => {
    vi.stubEnv('VITE_API_BASE_URL', '')
    expect(apiUrl('/api/events')).toBe('/api/events')
  })

  it('puts the configured backend address in front of the path', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://ticketcraft-api.onrender.com')
    expect(apiUrl('/api/events')).toBe('https://ticketcraft-api.onrender.com/api/events')
  })

  it('does not double the slash when the base URL ends with one', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://ticketcraft-api.onrender.com/')
    expect(apiUrl('/api/events')).toBe('https://ticketcraft-api.onrender.com/api/events')
  })

  it('ignores surrounding whitespace in the setting', () => {
    vi.stubEnv('VITE_API_BASE_URL', '  https://ticketcraft-api.onrender.com  ')
    expect(apiUrl('/api/events?name=rock')).toBe('https://ticketcraft-api.onrender.com/api/events?name=rock')
  })
})

describe('request with a configured base URL', () => {
  let fetchMock
  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('sends the request to the backend host', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://ticketcraft-api.onrender.com')

    await request('/api/events', { token: 'jwt' })

    expect(fetchMock.mock.calls[0][0]).toBe('https://ticketcraft-api.onrender.com/api/events')
  })

  it('stays on the same host when nothing is configured', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '')

    await request('/api/events')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events')
  })
})
