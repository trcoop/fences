import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as h from '../../engine/history'
import type { GameState } from '../../engine/history'
import type { Placement } from '../../engine/hints/types'
import type { Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { releaseAutos } from '../../engine/aids'
import { crossZeros } from '../../engine/zeros'
import { loadGame, saveGame, saveLastPuzzle } from '../../storage'
import { useDelayedAutoCross } from './useDelayedAutoCross'

/** One puzzle's game: moves, checkpoints, autosave, and when to announce a win. */
export function useGame(puzzle: Puzzle, autoCross: boolean) {
  const [initial] = useState(() => loadGame(puzzle))
  const [game, setGame] = useState<GameState>(() => (autoCross ? crossZeros(puzzle, initial.game) : initial.game))
  const gameRef = useRef(game)
  const [everSolved, setEverSolved] = useState(initial.solved)
  const solved = isSolved(puzzle, game.marks)
  const [showWin, setShowWin] = useState(false)
  const wasSolved = useRef(solved)

  /** Every change goes through here, so rapid taps between renders build on each other. */
  const update = useCallback((fn: (s: GameState) => GameState) => {
    const next = fn(gameRef.current)
    if (next === gameRef.current) return
    gameRef.current = next
    setGame(next)
  }, [])

  const autos = useDelayedAutoCross(puzzle, autoCross, update)

  // Turning auto-cross on crosses the 0s at once (not an undo step).
  useEffect(() => {
    if (autoCross) update((s) => crossZeros(puzzle, s))
  }, [autoCross, puzzle, update])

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

  /** Pending auto-crosses go into their own tap first; `fn` follows. */
  const after = useCallback(
    (fn: (s: GameState) => GameState) => () => {
      autos.flush()
      update(fn)
    },
    [autos, update],
  )
  /** Pending auto-crosses are dropped: the board is about to change under them. */
  const instead = useCallback(
    (fn: (s: GameState) => GameState) => () => {
      autos.cancel()
      update(fn)
    },
    [autos, update],
  )

  return {
    game,
    levels,
    solved,
    showWin,
    dismissWin: useCallback(() => setShowWin(false), []),
    tap: autos.tap,
    undo: useMemo(() => instead(h.undo), [instead]),
    redo: useMemo(() => instead(h.redo), [instead]),
    restart: useMemo(() => instead((s) => (autoCross ? crossZeros(puzzle, h.restart(s)) : h.restart(s))), [instead, autoCross, puzzle]),
    checkpoint: useMemo(() => after(h.checkpoint), [after]),
    returnToCheckpoint: useMemo(() => instead(h.returnToCheckpoint), [instead]),
    keepCheckpoint: useMemo(() => after(h.keepCheckpoint), [after]),
    /** The board with any pending auto-crosses in, for checking. */
    settle: useCallback(() => (autos.flush(), gameRef.current.marks), [autos]),
    /** Locks the board; returns how many history steps that dropped. */
    lockIn: useCallback(() => {
      const before = gameRef.current.past.length
      update(h.lockIn)
      return before - gameRef.current.past.length
    }, [update]),
    toLock: useMemo(() => instead((s) => (autoCross ? crossZeros(puzzle, h.goToLock(s)) : h.goToLock(s))), [instead, autoCross, puzzle]),
    /** Place several marks as one undoable move (a hint). */
    place: useCallback((ps: Placement[]) => after((s) => {
      const next = h.place(s, ps)
      return next === s ? s : releaseAutos(puzzle, next)
    })(), [after, puzzle]),
  }
}
