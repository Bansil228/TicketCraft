import Logo from './Logo'

/** Shared look for the login and register pages: gradient backdrop and a centred card. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-forest via-[#0b1d14] to-surface px-4 py-10">
      {/* Decorative glows, hidden from assistive tech. */}
      <div aria-hidden="true" className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-neon/20 blur-3xl" />

      <svg aria-hidden="true" viewBox="0 0 64 40" style={{ '--tilt': '-14deg' }} className="animate-float absolute left-[8%] top-[18%] hidden h-24 w-40 text-gold/10 lg:block" fill="currentColor">
        <path d="M4 6h56v10a4 4 0 0 0 0 8v10H4V24a4 4 0 0 0 0-8z" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 64 40" style={{ '--tilt': '10deg' }} className="animate-float absolute bottom-[14%] right-[9%] hidden h-20 w-32 text-neon/25 [animation-delay:2s] lg:block" fill="currentColor">
        <path d="M4 6h56v10a4 4 0 0 0 0 8v10H4V24a4 4 0 0 0 0-8z" />
      </svg>

      <div className="animate-fade-up relative w-full max-w-md rounded-3xl border border-neon/40 bg-surface/95 p-8 shadow-[0_0_40px_rgba(168,85,247,0.25)] backdrop-blur sm:p-10">
        <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px rounded-b-full bg-gradient-to-r from-transparent via-neon to-transparent shadow-[0_0_8px_#a855f7]" />
        <Logo className="mb-6" />
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </main>
  )
}
