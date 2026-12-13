import Button from './Button'

/** Primary form button that shows a busy label and ignores clicks while submitting. */
export default function SubmitButton({ children, busyLabel, submitting }) {
  return (
    <Button type="submit" disabled={submitting} className="w-full">
      {submitting ? busyLabel : children}
    </Button>
  )
}
