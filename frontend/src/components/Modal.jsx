import { useEffect, useId, useRef } from 'react'

const FIRST_FOCUSABLE = 'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)'

/**
 * Accessible dialog over a dimmed backdrop. Escape or a backdrop click calls onClose.
 * On open, focus moves to the first field (or button); on close it returns to the opener.
 */
export default function Modal({ title, onClose, children }) {
  const titleId = useId()
  const dialogRef = useRef(null)

  useEffect(() => {
    const opener = document.activeElement
    dialogRef.current?.querySelector(FIRST_FOCUSABLE)?.focus()
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    const closeOnEscape = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm p-4 sm:items-center"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl border border-neon/40 bg-surface p-6 shadow-[0_0_40px_rgba(168,85,247,0.25)] sm:p-8"
      >
        <h2 id={titleId} className="mb-5 text-xl font-bold text-slate-900">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
