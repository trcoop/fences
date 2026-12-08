import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * The keys that have been present without a break for at least `delay` ms.
 * A key that disappears is dropped at once (and must wait again if it comes back).
 */
export function useSettled(keys: string[], delay: number): Set<string> {
  const since = useRef(new Map<string, number>())
  const [, tick] = useState(0)
  const now = performance.now()
  const map = since.current
  const present = new Set(keys)
  for (const k of map.keys()) if (!present.has(k)) map.delete(k)
  for (const k of keys) if (!map.has(k)) map.set(k, now)

  const settled = new Set<string>()
  let due = Infinity // when the next key settles
  for (const [k, t] of map) {
    if (now - t >= delay) settled.add(k)
    else due = Math.min(due, t + delay)
  }
  useEffect(() => {
    if (due === Infinity) return
    const id = setTimeout(() => tick((n) => n + 1), due - performance.now() + 16)
    return () => clearTimeout(id)
  }, [due])
  return useMemo(() => settled, [[...settled].join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
}
