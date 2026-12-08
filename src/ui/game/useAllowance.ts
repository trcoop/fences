import { useCallback, useEffect, useRef, useState } from 'react'
import { afterUndo, checksLeft, hintsLeft, loadUses, restartUses, saveUses, takeCheck, takeHint, type Uses } from '../../allowance'
import type { GameState } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'

/** The puzzle's remaining hints and wrong checks, saved as they are spent. */
export function useAllowance(puzzle: Puzzle, game: GameState) {
  const [uses, setUses] = useState(() => loadUses(puzzle.id))
  const ref = useRef(uses)
  const set = useCallback(
    (next: Uses) => {
      if (next === ref.current) return
      ref.current = next
      saveUses(puzzle.id, next)
      setUses(next)
    },
    [puzzle.id],
  )
  useEffect(() => set(afterUndo(ref.current, game.past.length, game.future.length > 0)), [game, set])

  return {
    /** Something has been used, which Restart would give back. */
    spent: uses.hints > 0 || uses.checks > 0,
    hintsLeft: hintsLeft(puzzle, uses),
    checksLeft: checksLeft(puzzle, uses),
    /** True if the hint may be shown (and pays for it). */
    useHint: useCallback(
      (sig: string) => {
        const next = takeHint(puzzle, ref.current, sig)
        if (next) set(next)
        return !!next
      },
      [puzzle, set],
    ),
    useCheck: useCallback((correct: boolean, board: string) => set(takeCheck(puzzle, ref.current, correct, board)), [puzzle, set]),
    shorten: useCallback(
      (n: number) => {
        const r = ref.current.restart
        if (r && n) set({ ...ref.current, restart: { ...r, floor: r.floor - n } })
      },
      [set],
    ),
    restart: useCallback((floor: number) => set(restartUses(ref.current, floor)), [set]),
  }
}
