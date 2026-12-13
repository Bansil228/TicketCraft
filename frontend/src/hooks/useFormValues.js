import { useCallback, useState } from 'react'

/**
 * State for a form of text inputs. Give each input a `name` matching a key of `initial`
 * and pass `handleChange` as its onChange.
 */
export function useFormValues(initial) {
  const [values, setValues] = useState(initial)
  const handleChange = useCallback(
    (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value })),
    [],
  )
  return { values, handleChange }
}
