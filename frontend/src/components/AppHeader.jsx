import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Logo from './Logo'

const navLink = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? 'text-gold shadow-[inset_0_-2px_0_#a855f7] hover:bg-slate-100'
      : 'text-slate-500 hover:bg-slate-100 hover:text-ink'
  }`

/** Top bar of every logged-in page: brand, navigation, the user's avatar and name, and logout. */
export default function AppHeader() {
  const { user, isAdmin, logout } = useAuth()
  const { notify } = useToast()

  function handleLogout() {
    logout()
    notify('You have been logged out')
  }
  return (
    <header className="sticky top-0 z-40 border-b border-neon/30 bg-surface/80 shadow-[0_1px_18px_rgba(168,85,247,0.15)] backdrop-blur-md">
      <div aria-hidden="true" className="h-px bg-gradient-to-r from-transparent via-neon to-transparent shadow-[0_0_8px_#a855f7]" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" aria-label="TicketCraft home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <NavLink to="/bookings" className={navLink}>
            My bookings
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLink}>
              Admin
            </NavLink>
          )}
          <span
            aria-hidden="true"
            className="ml-1 hidden h-8 w-8 items-center justify-center rounded-full bg-gold text-sm font-bold text-forest ring-1 ring-neon/60 sm:flex"
          >
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="hidden text-sm font-medium text-slate-700 sm:inline">{user.name}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-red-500/100/10 hover:text-red-400"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  )
}
