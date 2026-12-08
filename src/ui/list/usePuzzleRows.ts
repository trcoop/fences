import { useMemo } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { puzzleStatus } from '../../progress'
import { loadGame } from '../../storage'

/** Each puzzle with its saved marks and status. */
export function usePuzzleRows(puzzles: Puzzle[]) {
  return useMemo(
    () =>
      puzzles.map((p) => {
        const { game, solved } = loadGame(p)
        return { p, marks: game.marks, status: puzzleStatus(p, game.marks, solved) }
      }),
    [puzzles],
  )
}
