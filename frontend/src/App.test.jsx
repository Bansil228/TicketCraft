import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import * as authApi from './api/auth'
import { ApiError } from './api/client'
import * as eventsApi from './api/events'
import { TOKEN_STORAGE_KEY } from './context/AuthContext'
import { adminUser, regularUser } from './test/fixtures'
import { renderApp } from './test/renderApp'
import { loginAs } from './test/session'

vi.mock('./api/auth')
vi.mock('./api/events')

describe('App routing', () => {
  beforeEach(() => {
    eventsApi.listEvents.mockResolvedValue([])
  })

  it('sends a logged-out visitor from the home page to login', () => {
    renderApp('/')
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })

  it('shows the dashboard to a logged-in user', async () => {
    loginAs(regularUser)
    renderApp('/')
    expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('shows a loading state, not the login page, while the session is restored', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt')
    authApi.getCurrentUser.mockReturnValue(new Promise(() => {})) // never resolves
    renderApp('/')

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(screen.queryByRole('heading', { name: /welcome back/i })).not.toBeInTheDocument()
  })

  it('sends the user to login when the stored token is no longer valid', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-jwt')
    authApi.getCurrentUser.mockRejectedValue(new ApiError('Invalid or expired token', 401))
    renderApp('/')

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('keeps logged-in users away from the login page', async () => {
    loginAs(regularUser)
    renderApp('/login')
    expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('logging out returns to the login page and clears the token', async () => {
    loginAs(regularUser)
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: /log out/i }))

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  describe('/admin', () => {
    it('is available to admins', async () => {
      loginAs(adminUser)
      renderApp('/admin')
      expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument()
    })

    it('sends regular users back to the dashboard', async () => {
      loginAs(regularUser)
      renderApp('/admin')

      expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /manage events/i })).not.toBeInTheDocument()
    })

    it('sends logged-out visitors to login', () => {
      renderApp('/admin')
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    })
  })
})
