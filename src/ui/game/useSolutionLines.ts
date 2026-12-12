import { useEffect, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { cachedSolution } from './solution'

/** How many lines the puzzle's loop has, worked out just after the board shows (null until then, or if unknown). */
export function useSolutionLines(puzzle: Puzzle): number | null {
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => {
    setTotal(null)
    const t = setTimeout(() => {
      const sol = cachedSolution(puzzle)
      setTotal(sol ? sol.filter((m) => m === 1).length : null)
    }, 0)
    return () => clearTimeout(t)
  }, [puzzle])
  return total
}
