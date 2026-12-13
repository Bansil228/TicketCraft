/** Brand mark: ticket icon (public/logo.svg) beside the TicketCraft wordmark. */
export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* Decorative: the wordmark beside it already names the brand. */}
      <img src="/logo.svg" alt="" className="h-9 w-9" />
      <span className="bg-gradient-to-r from-brand-600 to-purple-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
        TicketCraft
      </span>
    </span>
  )
}
