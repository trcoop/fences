import { useCallback, useEffect, useState } from 'react'
import type { GameState } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { createClock, freshTimer, loadTimer, observe, saveTimer } from '../../timer'

/** The puzzle's persisted clock: pauses while the page is hidden and when the puzzle is left. */
export function useTimer(puzzle: Puzzle, game: GameState, solved: boolean) {
  const [clock] = useState(() => createClock(loadTimer(puzzle, game)))
  const [newBest, setNewBest] = useState(false)
  const save = useCallback(() => saveTimer(puzzle.id, clock.get()), [puzzle.id, clock])

  useEffect(() => {
    const onVisibility = () => {
      clock.setVisible(document.visibilityState === 'visible')
      save()
    }
    const leave = () => {
      clock.setVisible(false)
      save()
    }
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', onVisibility)
    // In case the app is killed without warning.
    const every = window.setInterval(save, 5000)
    return () => {
      clearInterval(every)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', onVisibility)
      leave()
    }
  }, [clock, save])

  useEffect(() => {
    if (observe(clock, puzzle, game, solved)) setNewBest(true)
    save()
  }, [clock, puzzle, game, solved, save])

  return {
    read: clock.get,
    newBest,
    /** A hint or Check was used. */
    aid: useCallback(() => {
      if (clock.get().done) return
      clock.set({ aided: true })
      save()
    }, [clock, save]),
    /** Locking dropped `n` steps from the history; that is not undoing. */
    shorten: useCallback((n: number) => clock.set({ floor: Math.max(0, clock.get().floor - n) }), [clock]),
    restart: useCallback(
      (floor: number) => {
        clock.set(freshTimer(floor))
        setNewBest(false)
        save()
      },
      [clock, save],
    ),
  }
}
