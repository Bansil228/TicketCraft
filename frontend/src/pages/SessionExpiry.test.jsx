import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '../context/AuthContext'
import { makeEvent, regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

// These tests use the real API client with a fake network, so they cover the whole path
// from a rejected request to the login page.

const json = (status, body) => ({ ok: status < 400, status, json: async () => body })
const EXPIRED = 'Your session has expired. Please log in again.'

describe('an expired session', () => {
  let routes
  beforeEach(() => {
    routes = {
      'GET /api/auth/me': () => json(200, regularUser),
      'GET /api/events': () => json(200, [makeEvent({ id: 1, name: 'Rock Night' })]),
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path, { method = 'GET' } = {}) => {
        const handler = routes[`${method} ${path}`]
        return handler ? handler() : json(404, { detail: 'Not found' })
      }),
    )
    localStorage.setItem(TOKEN_STORAGE_KEY, 'old-jwt')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends the user to the login page with an explanation when an action is rejected', async () => {
    routes['POST /api/events/1/book'] = () => json(401, { detail: 'Invalid or expired token' })
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: /book rock night/i }))
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(screen.getByText(EXPIRED)).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('does the same when the page data itself is rejected', async () => {
    routes['GET /api/events'] = () => json(401, { detail: 'Invalid or expired token' })
    renderApp('/')

    expect(await screen.findByText(EXPIRED)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })

  it('explains a stored token that /me rejects', async () => {
    routes['GET /api/auth/me'] = () => json(401, { detail: 'Invalid or expired token' })
    renderApp('/')

    expect(await screen.findByText(EXPIRED)).toBeInTheDocument()
  })

  it('does not show the notice after a normal logout', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: /log out/i }))

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument()
  })

  it('does not treat wrong login credentials as an expired session', async () => {
    localStorage.clear()
    routes['POST /api/auth/login'] = () => json(401, { detail: 'Incorrect email or password' })
    const user = userEvent.setup()
    renderApp('/login')

    await user.type(screen.getByLabelText(/email/i), 'ann@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument()
  })

  it('clears the notice once the user logs in again', async () => {
    routes['GET /api/events'] = () => json(401, { detail: 'Invalid or expired token' })
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByText(EXPIRED)

    routes['GET /api/events'] = () => json(200, [makeEvent({ id: 1, name: 'Rock Night' })])
    routes['POST /api/auth/login'] = () => json(200, { access_token: 'new-jwt', token_type: 'bearer' })
    await user.type(screen.getByLabelText(/email/i), 'ann@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument()
  })
})
