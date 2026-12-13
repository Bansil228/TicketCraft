import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as authApi from '../api/auth'

export const TOKEN_STORAGE_KEY = 'ticketcraft.token'

const AuthContext = createContext(null)

/**
 * Holds the session. The JWT lives in state for rendering and in localStorage so a page
 * refresh keeps the user logged in. The token carries no profile, so the user (name and
 * role) is fetched from /me whenever a token is present. Components never touch storage.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [user, setUser] = useState(null)
  const [sessionError, setSessionError] = useState('')
  const freshLogin = useRef(null) // 'login' | 'register' until the greeting has been shown

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setUser(null)
    setSessionError('')
  }, [])

  const saveToken = useCallback((newToken) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken)
    setSessionError('')
    setToken(newToken)
  }, [])

  useEffect(() => {
    if (token === null) return undefined
    let cancelled = false // ignore a response that arrives after logout or a token change
    ;(async () => {
      try {
        const profile = await authApi.getCurrentUser(token)
        if (!cancelled) setUser(profile)
      } catch (error) {
        if (cancelled) return
        // 401: the stored token is expired or invalid. Anything else (network) keeps it.
        if (error.status === 401) logout()
        else setSessionError(error.message)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, logout])

  const login = useCallback(
    async (credentials) => {
      saveToken(await authApi.login(credentials))
      freshLogin.current = 'login'
    },
    [saveToken],
  )

  // The register endpoint returns no token, so sign in right after creating the account.
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password })
      await login({ email, password })
      freshLogin.current = 'register'
    },
    [login],
  )

  // Returns how this session began ('login' or 'register') exactly once, then null.
  const takeFreshLogin = useCallback(() => {
    const kind = freshLogin.current
    freshLogin.current = null
    return kind
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: token !== null,
      isAdmin: user?.role === 'admin',
      // Derived, not stored: true from the first render with a token until /me answers.
      loading: token !== null && user === null && sessionError === '',
      sessionError,
      login,
      register,
      logout,
      takeFreshLogin,
    }),
    [token, user, sessionError, login, register, logout, takeFreshLogin],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
