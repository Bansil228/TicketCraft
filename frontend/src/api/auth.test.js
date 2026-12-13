import { afterEach, beforeEach, vi } from 'vitest'
import { getCurrentUser, login, register } from './auth'
import { ApiError } from './client'

// Builds a minimal fetch Response stand-in carrying a JSON body.
const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

describe('auth API', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('login posts the credentials as JSON and returns the access token', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { access_token: 'jwt-123', token_type: 'bearer' }))

    const token = await login({ email: 'a@b.com', password: 'secret123' })

    expect(token).toBe('jwt-123')
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/login')
    expect(options.method).toBe('POST')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(options.body)).toEqual({ email: 'a@b.com', password: 'secret123' })
  })

  it('register posts name, email and password and returns the created user', async () => {
    const user = { id: 1, name: 'Ann', email: 'a@b.com', role: 'user' }
    fetchMock.mockResolvedValue(jsonResponse(201, user))

    const created = await register({ name: 'Ann', email: 'a@b.com', password: 'secret123' })

    expect(created).toEqual(user)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/register')
    expect(JSON.parse(options.body)).toEqual({ name: 'Ann', email: 'a@b.com', password: 'secret123' })
  })

  it('throws an ApiError carrying the backend detail message and status', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { detail: 'Incorrect email or password' }))

    await expect(login({ email: 'a@b.com', password: 'wrong' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Incorrect email or password',
    })
    await expect(login({ email: 'a@b.com', password: 'wrong' })).rejects.toBeInstanceOf(ApiError)
  })

  it('turns FastAPI validation errors into one readable message', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(422, {
        detail: [{ loc: ['body', 'password'], msg: 'String should have at least 8 characters' }],
      }),
    )

    await expect(register({ name: 'Ann', email: 'a@b.com', password: 'short' })).rejects.toMatchObject({
      status: 422,
      message: 'Password: String should have at least 8 characters',
    })
  })

  it('reports a friendly error when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: expect.stringMatching(/reach the server/i),
    })
  })

  it('getCurrentUser fetches the profile of the token owner', async () => {
    const user = { id: 1, name: 'Ann', email: 'a@b.com', role: 'admin' }
    fetchMock.mockResolvedValue(jsonResponse(200, user))

    const profile = await getCurrentUser('jwt-123')

    expect(profile).toEqual(user)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/me')
    expect(options.method).toBe('GET')
    expect(options.headers.Authorization).toBe('Bearer jwt-123')
  })
})
