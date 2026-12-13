import { useState } from 'react'

/**
 * Wraps an async submit action with `submitting` and `error` state, so every form
 * handles loading and server errors the same way.
 */
export function useFormSubmit(action) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function submit(values) {
    setSubmitting(true)
    setError('')
    try {
      await action(values)
    } catch (caught) {
      setError(caught.message)
      setSubmitting(false)
    }
    // On success the caller's route changes, so there is nothing left to reset.
  }

  return { submit, submitting, error }
}
