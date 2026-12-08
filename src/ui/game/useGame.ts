import { useCallback, useEffect, useRef, useState } from 'react'
import { apply, redo, restart, undo, type GameState } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { loadGame, saveGame, saveLastPuzzle } from '../../storage'

/** One puzzle's game: moves, autosave, and when to announce a win. */
export function useGame(puzzle: Puzzle) {
  const [initial] = useState(() => loadGame(puzzle))
  const [game, setGame] = useState<GameState>(initial.game)
  const [everSolved, setEverSolved] = useState(initial.solved)
  const solved = isSolved(puzzle, game.marks)
  const [showWin, setShowWin] = useState(false)
  const wasSolved = useRef(solved)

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

  return {
    game,
    solved,
    showWin,
    dismissWin: useCallback(() => setShowWin(false), []),
    tap: useCallback((edge: number) => setGame((g) => apply(g, edge)), []),
    undo: useCallback(() => setGame(undo), []),
    redo: useCallback(() => setGame(redo), []),
    restart: useCallback(() => setGame(restart), []),
  }
}
