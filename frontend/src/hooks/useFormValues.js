import { useCallback, useState } from 'react'

/**
 * State for a form of text inputs. Give each input a `name` matching a key of `initial`
 * and pass `handleChange` as its onChange. `reset` restores the initial values.
 */
export function useFormValues(initial) {
  const [initialValues] = useState(initial)
  const [values, setValues] = useState(initial)
  const handleChange = useCallback(
    (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value })),
    [],
  )
  const reset = useCallback(() => setValues(initialValues), [initialValues])
  return { values, handleChange, reset }
}
