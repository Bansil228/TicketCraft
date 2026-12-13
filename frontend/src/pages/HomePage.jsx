import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

/** Temporary landing page for logged-in users; replaced by the events dashboard next. */
export default function HomePage() {
  const { logout } = useAuth()
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <Logo />
      <button
        type="button"
        onClick={logout}
        className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
      >
        Log out
      </button>
    </header>
  )
}
