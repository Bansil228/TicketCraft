import { useEffect, useId } from 'react'

/** Accessible dialog over a dimmed backdrop. Escape or a backdrop click calls onClose. */
export default function Modal({ title, onClose, children }) {
  const titleId = useId()

  useEffect(() => {
    const closeOnEscape = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 sm:items-center"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <h2 id={titleId} className="mb-5 text-xl font-bold text-slate-900">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
