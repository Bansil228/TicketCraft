import { screen } from '@testing-library/react'
import { vi } from 'vitest'
import { renderApp } from '../test/renderApp'

vi.mock('../api/auth')
vi.mock('../api/events')

describe('auto-focus on the auth pages', () => {
  it('puts the cursor in the email field on the login page', () => {
    renderApp('/login')
    expect(screen.getByLabelText(/email/i)).toHaveFocus()
  })

  it('puts the cursor in the name field on the register page', () => {
    renderApp('/register')
    expect(screen.getByLabelText(/full name/i)).toHaveFocus()
  })
})
