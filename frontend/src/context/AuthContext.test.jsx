import { act, renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import * as authApi from '../api/auth'
import { AuthProvider, TOKEN_STORAGE_KEY, useAuth } from './AuthContext'

vi.mock('../api/auth')

const setup = () => renderHook(() => useAuth(), { wrapper: AuthProvider })

describe('AuthContext', () => {
  it('starts logged out when no token is stored', () => {
    const { result } = setup()
    expect(result.current.token).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('restores a previously stored token', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'saved-jwt')
    const { result } = setup()
    expect(result.current.token).toBe('saved-jwt')
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('login stores the token and marks the user authenticated', async () => {
    authApi.login.mockResolvedValue('new-jwt')
    const { result } = setup()

    await act(() => result.current.login({ email: 'a@b.com', password: 'secret123' }))

    expect(authApi.login).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret123' })
    expect(result.current.isAuthenticated).toBe(true)
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-jwt')
  })

  it('a failed login rethrows the error and stays logged out', async () => {
    authApi.login.mockRejectedValue(new Error('Incorrect email or password'))
    const { result } = setup()

    await expect(
      act(() => result.current.login({ email: 'a@b.com', password: 'bad' })),
    ).rejects.toThrow('Incorrect email or password')

    expect(result.current.isAuthenticated).toBe(false)
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('register creates the account and then logs the user in', async () => {
    authApi.register.mockResolvedValue({ id: 1 })
    authApi.login.mockResolvedValue('fresh-jwt')
    const { result } = setup()

    await act(() => result.current.register({ name: 'Ann', email: 'a@b.com', password: 'secret123' }))

    expect(authApi.register).toHaveBeenCalledWith({ name: 'Ann', email: 'a@b.com', password: 'secret123' })
    expect(authApi.login).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret123' })
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('does not log in when registration fails', async () => {
    authApi.register.mockRejectedValue(new Error('An account with this email already exists'))
    const { result } = setup()

    await expect(
      act(() => result.current.register({ name: 'Ann', email: 'a@b.com', password: 'secret123' })),
    ).rejects.toThrow('already exists')
    expect(authApi.login).not.toHaveBeenCalled()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('logout clears the token from state and storage', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'saved-jwt')
    const { result } = setup()

    act(() => result.current.logout())

    expect(result.current.isAuthenticated).toBe(false)
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
