import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import * as authApi from '../api/auth'

export const TOKEN_STORAGE_KEY = 'ticketcraft.token'

const AuthContext = createContext(null)

/**
 * Holds the session: the JWT lives in state for rendering and in localStorage so a
 * page refresh keeps the user logged in. Components never touch storage themselves.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY))

  const saveToken = useCallback((newToken) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken)
    setToken(newToken)
  }, [])

  const login = useCallback(
    async (credentials) => saveToken(await authApi.login(credentials)),
    [saveToken],
  )

  // The register endpoint returns no token, so sign in right after creating the account.
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password })
      await login({ email, password })
    },
    [login],
  )

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
  }, [])

  const value = useMemo(
    () => ({ token, isAuthenticated: token !== null, login, register, logout }),
    [token, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
