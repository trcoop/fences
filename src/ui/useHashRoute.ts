import { useCallback, useEffect, useRef, useState } from 'react'

/** Routes live in the hash so reloads and the back button work on Pages. */
export type Route = { kind: 'list' } | { kind: 'new' } | { kind: 'puzzle'; id: string } | { kind: 'shared'; code: string }

function readRoute(): Route {
  if (location.hash === '#/new') return { kind: 'new' }
  const m = location.hash.match(/^#\/p\/([\w-]+)$/)
  if (m) return { kind: 'puzzle', id: m[1] }
  // A shared puzzle: `#/s/<code>` (see src/engine/share.ts).
  const s = location.hash.match(/^#\/s\/([0-9a-zA-Z]+)$/)
  return s ? { kind: 'shared', code: s[1] } : { kind: 'list' }
}

/** The current screen, with navigation that always lets Back return to the list. */
export function useHashRoute() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // From the list we push a history entry; from any other screen we replace it.
  const pushed = useRef(false)
  const go = useCallback((hash: string) => {
    if (readRoute().kind !== 'list') location.replace(hash)
    else {
      pushed.current = true
      location.hash = hash
    }
  }, [])
  const open = useCallback((id: string) => go(`#/p/${id}`), [go])
  const openNew = useCallback(() => go('#/new'), [go])

  const back = useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      history.back()
    } else location.replace('#')
  }, [])

  return { route, open, openNew, back }
}
