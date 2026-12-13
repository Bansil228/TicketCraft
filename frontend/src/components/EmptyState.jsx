/** Dashed placeholder shown when a list has nothing to display. */
export default function EmptyState({ children }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">{children}</p>
}
