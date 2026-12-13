import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import * as authApi from '../api/auth'
import { ApiError } from '../api/client'
import * as eventsApi from '../api/events'
import { regularUser } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/auth')
vi.mock('../api/events')

const fillAndSubmit = async (user, { email = 'ann@example.com', password = 'secret123' } = {}) => {
  if (email) await user.type(screen.getByLabelText(/email/i), email)
  if (password) await user.type(screen.getByLabelText(/^password$/i), password)
  await user.click(screen.getByRole('button', { name: /log in/i }))
}

describe('LoginPage', () => {
  // After a successful login the app lands on the dashboard, which loads the user and events.
  beforeEach(() => {
    authApi.getCurrentUser.mockResolvedValue(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
  })

  it('shows the logo, the fields and a link to registration', () => {
    renderApp('/login')
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register')
  })

  it('logs in with the entered credentials and lands on the home page', async () => {
    authApi.login.mockResolvedValue('jwt-123')
    const user = userEvent.setup()
    renderApp('/login')

    await fillAndSubmit(user)

    expect(authApi.login).toHaveBeenCalledWith({ email: 'ann@example.com', password: 'secret123' })
    expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('shows the server error and stays on the form when login fails', async () => {
    authApi.login.mockRejectedValue(new ApiError('Incorrect email or password', 401))
    const user = userEvent.setup()
    renderApp('/login')

    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
    expect(screen.getByRole('button', { name: /log in/i })).toBeEnabled()
  })

  it('asks for missing fields without calling the API', async () => {
    const user = userEvent.setup()
    renderApp('/login')

    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('disables the button while the request is in flight', async () => {
    authApi.login.mockReturnValue(new Promise(() => {})) // never resolves
    const user = userEvent.setup()
    renderApp('/login')

    await fillAndSubmit(user)

    expect(screen.getByRole('button', { name: /logging in/i })).toBeDisabled()
  })
})
