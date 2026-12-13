import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import AppHeader from './AppHeader'

/** Shell for logged-in pages: the header above the routed page content, and a quiet footer. */
export default function AppLayout() {
  const { user, takeFreshLogin } = useAuth()
  const { notify } = useToast()

  // Greet the user once, right after they log in or register (not on a page refresh).
  useEffect(() => {
    const kind = takeFreshLogin()
    if (kind === 'login') notify(`Welcome back, ${user.name}!`)
    if (kind === 'register') notify(`Account created. Welcome, ${user.name}!`)
  }, [takeFreshLogin, notify, user.name])

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-neon/20 py-6 text-center text-sm text-slate-400">
        <span aria-hidden="true" className="mr-1 text-accent-500">✦</span>
        Crafted for unforgettable nights out
      </footer>
    </div>
  )
}
