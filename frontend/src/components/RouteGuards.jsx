import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import FormError from './FormError'
import PageLoader from './PageLoader'

/**
 * Renders the nested routes only for logged-in users; everyone else goes to login.
 * While the user behind a stored token is being loaded it shows a loader, so a valid
 * session never flashes the login page.
 */
export function ProtectedRoute() {
  const { isAuthenticated, loading, sessionError, logout } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (loading) return <PageLoader />
  if (sessionError) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6">
        <FormError message={sessionError} />
        <button type="button" onClick={logout} className="font-semibold text-brand-600">
          Log out
        </button>
      </div>
    )
  }
  return <Outlet />
}

/** Login and register are for guests: logged-in users are sent to the dashboard. */
export function GuestRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />
}

/** Nest inside ProtectedRoute. Non-admins go back to the dashboard; the API enforces it too. */
export function AdminRoute() {
  const { isAdmin } = useAuth()
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />
}
