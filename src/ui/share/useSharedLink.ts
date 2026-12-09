import { useEffect, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { openShared } from '../../sharedPuzzle'
import type { Route } from '../useHashRoute'

/**
 * Follows a shared link (`#/s/<code>`): opens the puzzle in place of the link,
 * or goes to the list with the reason it couldn't.
 */
export function useSharedLink(route: Route, known: Puzzle[]) {
  const [error, setError] = useState('')
  const code = route.kind === 'shared' ? route.code : null
  useEffect(() => {
    if (code === null) return
    const r = openShared(code, known)
    if ('id' in r) location.replace(`#/p/${r.id}`)
    else {
      setError(r.error)
      location.replace('#')
    }
    // Only a new link is followed; the list of known puzzles changing doesn't matter.
  }, [code])
  return { error, clear: () => setError('') }
}
