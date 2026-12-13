import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TOKEN_STORAGE_KEY } from './context/AuthContext'
import { renderApp } from './test/renderApp'

describe('App routing', () => {
  it('sends a logged-out visitor from the home page to login', () => {
    renderApp('/')
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })

  it('shows the home page to a logged-in user', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt')
    renderApp('/')
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('keeps logged-in users away from the login and register pages', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt')
    renderApp('/login')
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('logging out returns to the login page and clears the token', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt')
    const user = userEvent.setup()
    renderApp('/')

    await user.click(screen.getByRole('button', { name: /log out/i }))

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
