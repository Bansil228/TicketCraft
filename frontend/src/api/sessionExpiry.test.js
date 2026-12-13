import { afterEach, beforeEach, vi } from 'vitest'
import { ApiError, request, setUnauthorizedHandler } from './client'

const respond = (status, body) => ({ ok: status < 400, status, json: async () => body })

describe('request: expired sessions', () => {
  let fetchMock
  let onUnauthorized

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
  })
  afterEach(() => {
    setUnauthorizedHandler(null)
    vi.unstubAllGlobals()
  })

  it('reports a 401 on a request that carried a token, passing that token along', async () => {
    fetchMock.mockResolvedValue(respond(401, { detail: 'Invalid or expired token' }))

    await expect(request('/api/events', { token: 'old-jwt' })).rejects.toThrow('Invalid or expired token')

    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(onUnauthorized).toHaveBeenCalledWith('old-jwt')
  })

  it('still throws an ApiError with status 401', async () => {
    fetchMock.mockResolvedValue(respond(401, { detail: 'Invalid or expired token' }))

    await expect(request('/api/events', { token: 'old-jwt' })).rejects.toMatchObject({
      name: ApiError.name,
      status: 401,
    })
  })

  it('ignores a 401 without a token, such as wrong login credentials', async () => {
    fetchMock.mockResolvedValue(respond(401, { detail: 'Incorrect email or password' }))

    await expect(request('/api/auth/login', { method: 'POST', body: {} })).rejects.toThrow()

    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('ignores other failures such as 403, 409 and 500', async () => {
    for (const status of [403, 404, 409, 500]) {
      fetchMock.mockResolvedValue(respond(status, { detail: 'nope' }))
      await expect(request('/api/events', { token: 'jwt' })).rejects.toThrow()
    }
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('works when no handler is registered', async () => {
    setUnauthorizedHandler(null)
    fetchMock.mockResolvedValue(respond(401, { detail: 'Invalid or expired token' }))

    await expect(request('/api/events', { token: 'jwt' })).rejects.toThrow('Invalid or expired token')
  })
})
