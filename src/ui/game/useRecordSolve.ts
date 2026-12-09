import { useEffect } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { recordSolve } from '../../stats'
import type { Timer } from '../../timer'

/** Counts the puzzle in the stats once it is solved (each puzzle counts once). */
export function useRecordSolve(puzzle: Puzzle, solved: boolean, read: () => Timer) {
  useEffect(() => {
    if (!solved) return
    const t = read()
    recordSolve({ id: puzzle.id, difficulty: puzzle.difficulty, ms: t.ms, timed: t.tracked, hinted: t.hinted ?? t.aided })
  }, [solved, puzzle, read])
}
