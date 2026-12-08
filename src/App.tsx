import { useCallback, useEffect, useRef, useState } from 'react'
import { PUZZLES } from './engine/puzzles'
import { GameScreen } from './ui/GameScreen'
import { ListScreen } from './ui/ListScreen'

/** Routes live in the hash (#/p/<id>) so reloads and the back button work on Pages. */
function readRoute(): string | null {
  const m = location.hash.match(/^#\/p\/([\w-]+)$/)
  return m && PUZZLES.some((p) => p.id === m[1]) ? m[1] : null
}

export function App() {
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

  const index = PUZZLES.findIndex((p) => p.id === id)
  if (index < 0) return <ListScreen puzzles={PUZZLES} onOpen={open} />
  return (
    <GameScreen
      key={id}
      puzzle={PUZZLES[index]}
      next={PUZZLES[index + 1] ?? null}
      onBack={back}
      onOpen={open}
    />
  )
}
