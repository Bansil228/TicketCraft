const VARIANTS = {
  primary:
    'bg-gold text-forest shadow-lg shadow-gold/20 hover:bg-gold-hover focus:ring-neon/30',
  secondary: 'border border-neon/50 text-ink hover:border-neon hover:shadow-[0_0_14px_rgba(168,85,247,0.4)] focus:ring-neon/25',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500/25',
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
