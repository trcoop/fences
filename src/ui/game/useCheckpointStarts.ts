import { useCallback, useEffect, useMemo, useState } from 'react'
import { checkpointStarts, revertStarts } from '../../engine/checkpointStarts'
import type { GameState } from '../../engine/history'
import type { StartMarks } from '../board/StartLayer'

const GHOST_MS = 6000
const NONE: number[] = []

/**
 * Where each open checkpoint's trial began, and after a revert, a short-lived
 * ghost of where the discarded trial began. The ghost is never saved: it goes
 * with the next change to the game, or after a few seconds.
 */
export function useCheckpointStarts(game: GameState) {
  const open = useMemo(() => checkpointStarts(game), [game.past]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ghost, setGhost] = useState<{ edges: number[]; at: GameState } | null>(null)

  useEffect(() => {
    if (!ghost) return
    const t = setTimeout(() => setGhost(null), GHOST_MS)
    return () => clearTimeout(t)
  }, [ghost])

  /** Call with the game before and after a revert. */
  const reverted = useCallback((before: GameState, after: GameState) => {
    if (after === before) return
    const edges = revertStarts(before)
    setGhost(edges.length ? { edges, at: after } : null)
  }, [])

  const shown = ghost && ghost.at === game ? ghost.edges : NONE
  const marks = useMemo<StartMarks>(() => ({ open, ghost: shown }), [open, shown])
  return { marks, reverted }
}
