/** Banner for errors that come back from the server. */
export default function FormError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      {message}
    </p>
  )
}
