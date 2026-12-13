const VARIANTS = {
  primary:
    'bg-gradient-to-r from-brand-600 to-purple-600 text-white shadow-lg shadow-brand-600/30 hover:from-brand-700 hover:to-purple-700 focus:ring-brand-100',
  secondary: 'border border-slate-300 text-slate-700 hover:bg-slate-50 focus:ring-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-100',
}

/** The one button style of the app: pick a variant, add layout classes through className. */
export default function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  return (
    <button
      type={type}
      className={`rounded-xl px-4 py-3 font-semibold transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
