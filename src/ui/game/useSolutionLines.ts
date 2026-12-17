import { useEffect, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { saveLoopLength, savedLoopLength } from '../../loopLengths'
import { cachedSolution } from './solution'

/** How many lines the puzzle's loop has, worked out just after the board shows (null until then, or if unknown). */
export function useSolutionLines(puzzle: Puzzle): number | null {
  const [total, setTotal] = useState<number | null>(() => savedLoopLength(puzzle.id))
  useEffect(() => {
    const known = savedLoopLength(puzzle.id)
    setTotal(known)
    if (known !== null) return
    const t = setTimeout(() => {
      const sol = cachedSolution(puzzle)
      const n = sol ? sol.filter((m) => m === 1).length : null
      if (n) saveLoopLength(puzzle.id, n)
      setTotal(n)
    }, 0)
    return () => clearTimeout(t)
  }, [puzzle])
  return total
}
