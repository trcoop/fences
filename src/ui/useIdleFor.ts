import { useEffect, useState } from 'react'

/**
 * True once `ms` of visible, focused time pass with no change to `key` while `active`.
 * A new key starts the wait again; a hidden or unfocused page pauses it; while not
 * active nothing runs, and becoming active starts a full wait.
 */
export function useIdleFor(ms: number, key: unknown, active: boolean): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    setIdle(false)
    if (!active) return
    let left = ms
    let since = 0
    let t: ReturnType<typeof setTimeout> | undefined
    const away = () => document.visibilityState === 'hidden'
    const run = () => {
      if (t !== undefined || away()) return
      since = Date.now()
      t = setTimeout(() => setIdle(true), left)
    }
    const pause = () => {
      if (t === undefined) return
      clearTimeout(t)
      t = undefined
      left = Math.max(0, left - (Date.now() - since))
    }
    const onVisibility = () => (away() ? pause() : run())
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', pause)
    window.addEventListener('focus', run)
    run()
    return () => {
      pause()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', pause)
      window.removeEventListener('focus', run)
    }
  }, [ms, key, active])
  return idle
}
