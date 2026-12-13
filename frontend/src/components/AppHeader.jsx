import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

/** Top bar of every logged-in page: brand, the user's name, admin link and logout. */
export default function AppHeader() {
  const { user, isAdmin, logout } = useAuth()
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" aria-label="TicketCraft home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
          <Link to="/bookings" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100">
            My bookings
          </Link>
          {isAdmin && (
            <Link to="/admin" className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-600 transition hover:bg-brand-50">
              Admin
            </Link>
          )}
          <span className="hidden text-sm font-medium text-slate-700 sm:inline">{user.name}</span>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  )
}
