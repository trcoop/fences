import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * True while something is happening (poke() calls, or hold(true)) and for
 * `linger` ms afterwards. Used to show the overview map only while navigating.
 */
export function useRecentActivity(linger: number) {
  const [recent, setRecent] = useState(false)
  const [held, setHeld] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const poke = useCallback(() => {
    setRecent(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setRecent(false), linger)
  }, [linger])

  const hold = useCallback(
    (on: boolean) => {
      setHeld(on)
      if (!on) poke()
    },
    [poke],
  )

  useEffect(() => () => clearTimeout(timer.current), [])

  return { active: recent || held, poke, hold }
}
