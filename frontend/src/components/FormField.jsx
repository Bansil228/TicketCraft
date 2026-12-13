/**
 * Labelled control with an inline, accessible error message. Renders an <input> by
 * default; pass as="select" (with <option> children) for a dropdown.
 */
export default function FormField({ id, label, error, as: Control = 'input', children, ...controlProps }) {
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <Control
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-xl border bg-forest px-4 py-2.5 text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-1 ${
          error
            ? 'border-red-400 focus:ring-red-400 focus:shadow-[0_0_14px_rgba(248,113,113,0.35)]'
            : 'border-neon/40 hover:border-neon/70 focus:border-neon focus:ring-neon focus:shadow-[0_0_14px_rgba(168,85,247,0.4)]'
        }`}
        {...controlProps}
      >
        {children}
      </Control>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
