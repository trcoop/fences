import { useEffect, useMemo, useState } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { autoHintsOff, idleHintShown, markIdleHintShown, turnAutoHintsOff } from '../../settings'
import { loadStats } from '../../stats'
import { firstBeginnerBoard, idleAction, idleDelay } from '../../idleHint'
import { useIdleFor } from '../useIdleFor'

/**
 * Help on the first Beginner board after a long pause without a move: the first time
 * ever the real hint opens by itself; later pauses ask "Would you like a hint?" (see
 * idleAction for the cap). "Don't show me again" turns automatic hints off for good.
 * `busy` (anything else open) holds the wait; `showHint` opens the Hint panel.
 */
export function useIdleHint(puzzle: Puzzle, marks: Mark[], busy: boolean, showHint: () => void) {
  const [asking, setAsking] = useState(false)
  const [asks, setAsks] = useState(0)
  const [off, setOff] = useState(autoHintsOff)
  const firstBoard = useMemo(() => firstBeginnerBoard(puzzle.difficulty, loadStats().solved.beginner), [puzzle.difficulty])
  const action = idleAction({ auto: !off, shown: idleHintShown(), firstBoard, asks })
  const idle = useIdleFor(idleDelay(asks), marks, action !== null && !asking && !busy)

  useEffect(() => {
    if (!idle) return
    if (action === 'show') {
      markIdleHintShown()
      showHint()
    } else if (action === 'ask') {
      setAsking(true)
      setAsks((n) => n + 1)
    }
  }, [idle]) // eslint-disable-line react-hooks/exhaustive-deps

  // A move, or anything else opening, means the question no longer fits.
  useEffect(() => setAsking(false), [marks])
  useEffect(() => {
    if (busy) setAsking(false)
  }, [busy])

  return {
    asking,
    yes: () => (setAsking(false), showHint()),
    no: () => setAsking(false),
    never: () => (setAsking(false), turnAutoHintsOff(), setOff(true)),
  }
}
