import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as h from '../../engine/history'
import type { GameState } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { crossZeros } from '../../engine/zeros'
import { loadGame, saveLastPuzzle } from '../../storage'
import { saveOrTidy } from '../../storageSpace'
import { useCheckpointStarts } from './useCheckpointStarts'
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

  // Storage full or blocked: say so (the game plays on) rather than lose moves silently.
  const [unsaved, setUnsaved] = useState(false)
  useEffect(() => setUnsaved(!saveOrTidy(puzzle, game, everSolved || solved)), [puzzle, game, everSolved, solved])

  const starts = useCheckpointStarts(game)
  const { reverted } = starts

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
    /** Where each open checkpoint's trial began (see StartLayer). */
    starts: starts.marks,
    solved,
    showWin,
    /** The latest move could not be saved. */
    unsaved,
    dismissWin: useCallback(() => setShowWin(false), []),
    tap: autos.tap,
    undo: useMemo(() => instead(h.undo), [instead]),
    redo: useMemo(() => instead(h.redo), [instead]),
    restart: useMemo(() => instead((s) => (autoCross ? crossZeros(puzzle, h.restart(s)) : h.restart(s))), [instead, autoCross, puzzle]),
    checkpoint: useMemo(() => after(h.checkpoint), [after]),
    returnToCheckpoint: useMemo(
      () =>
        instead((s) => {
          const next = h.returnToCheckpoint(s)
          reverted(s, next)
          return next
        }),
      [instead, reverted],
    ),
    keepCheckpoint: useMemo(() => after(h.keepCheckpoint), [after]),
    /** The board with any pending auto-crosses in, for checking. */
    settle: useCallback(() => (autos.flush(), gameRef.current.marks), [autos]),
    lock: useMemo(() => after(h.lock), [after]),
    unlock: useMemo(() => after(h.unlock), [after]),
    toLock: useMemo(() => instead((s) => (autoCross ? crossZeros(puzzle, h.goToLock(s)) : h.goToLock(s))), [instead, autoCross, puzzle]),
    /** Place several marks as one undoable move (a hint). */
    place: autos.place,
  }
}
