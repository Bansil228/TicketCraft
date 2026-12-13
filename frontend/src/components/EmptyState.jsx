/** Dashed placeholder shown when a list has nothing to display. */
export default function EmptyState({ children }) {
  return (
    <div className="animate-fade-up rounded-2xl border border-dashed border-neon/30 bg-surface/70 p-10 text-center">
      {/* Decorative ticket outline. */}
      <svg aria-hidden="true" viewBox="0 0 64 40" className="mx-auto mb-4 h-12 w-20 text-gold/50" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M4 6h56v10a4 4 0 0 0 0 8v10H4V24a4 4 0 0 0 0-8z" strokeLinejoin="round" />
        <path d="M44 6v28" strokeDasharray="3 4" />
      </svg>
      <p className="text-slate-500">{children}</p>
    </div>
  )
}
