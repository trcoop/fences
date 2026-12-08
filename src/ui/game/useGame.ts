import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { autoCrosses } from '../../engine/aids'
import * as h from '../../engine/history'
import type { GameState } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { loadGame, saveGame, saveLastPuzzle } from '../../storage'

/** One puzzle's game: moves, checkpoints, autosave, and when to announce a win. */
export function useGame(puzzle: Puzzle, autoCross: boolean) {
  const [initial] = useState(() => loadGame(puzzle))
  const [game, setGame] = useState<GameState>(initial.game)
  const [everSolved, setEverSolved] = useState(initial.solved)
  const solved = isSolved(puzzle, game.marks)
  const [showWin, setShowWin] = useState(false)
  const wasSolved = useRef(solved)
  const cross = useRef(autoCross)
  cross.current = autoCross

  useEffect(() => saveLastPuzzle(puzzle.id), [puzzle.id])

  useEffect(() => {
    if (solved && !wasSolved.current) {
      setShowWin(true)
      setEverSolved(true)
    }
    if (!solved) setShowWin(false)
    wasSolved.current = solved
  }, [solved])

  useEffect(() => saveGame(puzzle, game, everSolved || solved), [puzzle, game, everSolved, solved])

  const levels = useMemo(() => h.markLevels(game), [game.marks, game.checkpoints]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    game,
    levels,
    solved,
    showWin,
    dismissWin: useCallback(() => setShowWin(false), []),
    tap: useCallback(
      (edge: number) => setGame((g) => h.apply(g, edge, cross.current ? (m) => autoCrosses(puzzle, m, edge) : undefined)),
      [puzzle],
    ),
    undo: useCallback(() => setGame(h.undo), []),
    redo: useCallback(() => setGame(h.redo), []),
    restart: useCallback(() => setGame(h.restart), []),
    checkpoint: useCallback(() => setGame(h.checkpoint), []),
    returnToCheckpoint: useCallback(() => setGame(h.returnToCheckpoint), []),
    keepCheckpoint: useCallback(() => setGame(h.keepCheckpoint), []),
  }
}
