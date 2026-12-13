/** Footer row of a dialog: two equal-width buttons (usually dismiss on the left, action on the right). */
export default function DialogActions({ children, className = '' }) {
  return <div className={`grid grid-cols-2 gap-3 ${className}`}>{children}</div>
}
