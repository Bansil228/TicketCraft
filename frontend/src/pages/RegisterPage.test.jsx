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

const fillForm = async (user, overrides = {}) => {
  const values = {
    name: 'Ann Lee',
    email: 'ann@example.com',
    password: 'secret123',
    confirm: 'secret123',
    ...overrides,
  }
  if (values.name) await user.type(screen.getByLabelText(/full name/i), values.name)
  if (values.email) await user.type(screen.getByLabelText(/email/i), values.email)
  if (values.password) await user.type(screen.getByLabelText(/^password$/i), values.password)
  if (values.confirm) await user.type(screen.getByLabelText(/confirm password/i), values.confirm)
  await user.click(screen.getByRole('button', { name: /create account/i }))
}

describe('RegisterPage', () => {
  // After a successful login the app lands on the dashboard, which loads the user and events.
  beforeEach(() => {
    authApi.getCurrentUser.mockResolvedValue(regularUser)
    eventsApi.listEvents.mockResolvedValue([])
  })

  it('shows the fields and a link back to login', () => {
    renderApp('/register')
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument()
    for (const label of [/full name/i, /email/i, /^password$/i, /confirm password/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login')
  })

  it('registers, logs the user in and lands on the home page', async () => {
    authApi.register.mockResolvedValue({ id: 1 })
    authApi.login.mockResolvedValue('jwt-123')
    const user = userEvent.setup()
    renderApp('/register')

    await fillForm(user)

    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Ann Lee',
      email: 'ann@example.com',
      password: 'secret123',
    })
    expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('shows the server error, such as a duplicate email', async () => {
    authApi.register.mockRejectedValue(new ApiError('An account with this email already exists', 409))
    const user = userEvent.setup()
    renderApp('/register')

    await fillForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists')
  })

  it('requires a name and an email', async () => {
    const user = userEvent.setup()
    renderApp('/register')

    await fillForm(user, { name: '', email: '' })

    expect(screen.getByText(/name is required/i)).toBeInTheDocument()
    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(authApi.register).not.toHaveBeenCalled()
  })

  it('requires a password of at least 8 characters', async () => {
    const user = userEvent.setup()
    renderApp('/register')

    await fillForm(user, { password: 'short', confirm: 'short' })

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(authApi.register).not.toHaveBeenCalled()
  })

  it('requires both passwords to match', async () => {
    const user = userEvent.setup()
    renderApp('/register')

    await fillForm(user, { confirm: 'different123' })

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(authApi.register).not.toHaveBeenCalled()
  })
})
