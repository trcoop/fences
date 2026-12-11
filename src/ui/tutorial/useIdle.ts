import { useEffect, useState } from 'react'

/** True once `ms` pass with no change to `key`; a new key starts the wait again. */
export function useIdle(ms: number, key: unknown): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    setIdle(false)
    const t = setTimeout(() => setIdle(true), ms)
    return () => clearTimeout(t)
  }, [ms, key])
  return idle
}
