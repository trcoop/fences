import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * True while something is happening (poke() calls) and for `linger` ms
 * afterwards. Used to show the overview map only while navigating.
 */
export function useRecentActivity(linger: number) {
  const [recent, setRecent] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const poke = useCallback(() => {
    setRecent(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setRecent(false), linger)
  }, [linger])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { active: recent, poke }
}
