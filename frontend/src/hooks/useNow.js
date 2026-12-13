import { useEffect, useState } from 'react'

/**
 * The current time in milliseconds, refreshed every `intervalMs`. Components use it
 * instead of calling Date.now() during render, so they stay pure and re-render when an
 * event starts while the page is open.
 */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])

  return now
}
