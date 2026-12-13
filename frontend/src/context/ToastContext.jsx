import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const ToastContext = createContext(null)

const DISMISS_AFTER_MS = 4000

const TYPE_STYLES = {
  success: 'border-emerald-400/30 text-emerald-200',
  error: 'border-red-400/40 text-red-300',
}
const TYPE_ICONS = { success: '✓', error: '!' }

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), DISMISS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [toast.id, onDismiss])

  return (
    <div
      data-type={toast.type}
      className={`animate-fade-up pointer-events-auto flex items-center gap-3 rounded-xl border bg-surface px-4 py-3 text-sm font-medium shadow-xl shadow-black/40 ${TYPE_STYLES[toast.type]}`}
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
          toast.type === 'error' ? 'bg-red-500/100' : 'bg-emerald-400/100'
        }`}
      >
        {TYPE_ICONS[toast.type]}
      </span>
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
        className="rounded-md px-1.5 text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        ×
      </button>
    </div>
  )
}

/** Gives the app `useToast().notify(message, type)`: short, self-closing confirmations. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])
  const notify = useCallback((message, type = 'success') => {
    nextId.current += 1
    setToasts((current) => [...current, { id: nextId.current, message, type }])
  }, [])

  const value = useMemo(() => ({ notify }), [notify])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end"
      >
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
