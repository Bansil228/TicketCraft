/** Primary action button that shows a busy label and ignores clicks while submitting. */
export default function SubmitButton({ children, busyLabel, submitting }) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="w-full rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-4 py-3 font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:from-brand-700 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {submitting ? busyLabel : children}
    </button>
  )
}
