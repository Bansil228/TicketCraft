import { afterEach, beforeEach, vi } from 'vitest'
import { request } from './client'

describe('request', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends the token as a Bearer Authorization header', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })

    await request('/api/events', { token: 'jwt-123' })

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-123')
  })

  it('sends no Authorization header without a token', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })

    await request('/api/auth/login')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('returns null for a 204 No Content response', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 204,
      json: async () => {
        throw new SyntaxError('Unexpected end of JSON input')
      },
    })

    await expect(request('/api/events/1', { method: 'DELETE', token: 'jwt' })).resolves.toBeNull()
  })
})
