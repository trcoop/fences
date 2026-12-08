import { useCallback, useEffect, useRef, useState } from 'react'
import { PUZZLES } from '../engine/puzzles'

/** Routes live in the hash (#/p/<id>) so reloads and the back button work on Pages. */
function readRoute(): string | null {
  const m = location.hash.match(/^#\/p\/([\w-]+)$/)
  return m && PUZZLES.some((p) => p.id === m[1]) ? m[1] : null
}

/** The open puzzle's id (null on the list), with navigation to and from it. */
export function useHashRoute() {
  const [id, setId] = useState(readRoute)

  useEffect(() => {
    const onHash = () => setId(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // From the list we push a history entry; from a game we replace it, so Back always returns to the list.
  const pushed = useRef(false)
  const open = useCallback((next: string) => {
    if (readRoute()) location.replace(`#/p/${next}`)
    else {
      pushed.current = true
      location.hash = `#/p/${next}`
    }
  }, [])

  const back = useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      history.back()
    } else location.replace('#')
  }, [])

  return { id, open, back }
}
