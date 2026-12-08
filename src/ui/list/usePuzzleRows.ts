import { useMemo } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { puzzleStatus, type Status } from '../../progress'
import { loadGame } from '../../storage'

export interface PuzzleRow {
  p: Puzzle
  marks: Mark[]
  status: Status
}

/** Each puzzle with its saved marks and status. */
export function usePuzzleRows(puzzles: Puzzle[]): PuzzleRow[] {
  return useMemo(
    () =>
      puzzles.map((p) => {
        const { game, solved } = loadGame(p)
        return { p, marks: game.marks, status: puzzleStatus(p, game.marks, solved) }
      }),
    [puzzles],
  )
}
