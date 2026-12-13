import Logo from './Logo'

/** Shared look for the login and register pages: gradient backdrop and a centred card. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-purple-700 px-4 py-10">
      {/* Decorative glows, hidden from assistive tech. */}
      <div aria-hidden="true" className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-accent-400/30 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-purple-400/30 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
        <Logo className="mb-6" />
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </main>
  )
}
