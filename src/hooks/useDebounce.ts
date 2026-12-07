import { useEffect, useState } from 'react'

/**
 * Debounce a value with a delay.
 * Useful for search inputs and other frequently changing values.
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])

  return debounced
}
