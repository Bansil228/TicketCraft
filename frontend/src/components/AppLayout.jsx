import { Outlet } from 'react-router-dom'
import AppHeader from './AppHeader'

/** Shell for logged-in pages: the header above the routed page content. */
export default function AppLayout() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </>
  )
}
