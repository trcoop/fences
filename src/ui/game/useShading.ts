import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { alignShadeCheckpoints, keepShadeCheckpoint, pushShadeCheckpoint, revertShadeCheckpoint } from '../../engine/shadeCheckpoints'
import { emptyShadeHistory, recordShades, redoShades, undoShades, type ShadeHistory } from '../../engine/shadeHistory'
import { cancelStroke, extendStroke, startStroke, type Stroke } from '../../engine/shadeStroke'
import { hasShades, noShades, type Shade } from '../../engine/shading'
import { loadShading, saveShading, type SavedShading } from '../../shadeStore'
import type { CellPainter } from '../board/painter'

/**
 * Inside/outside shading, whether taps paint cells instead of edges, and
 * shading's own undo/redo (apart from the line history; see the design doc),
 * and a snapshot of it per open checkpoint (`level` of them). Saved with the
 * puzzle, except on a lesson board, which starts from `lesson` and is never saved.
 */
export function useShading(puzzle: Puzzle, level: number, lesson?: { shades: Shade[]; on: boolean }) {
  const [state, setState] = useState(() => (lesson ? { shades: lesson.shades, history: emptyShadeHistory(), checkpoints: [] } : loadShading(puzzle)))
  const [on, setOn] = useState(!!lesson?.on)
  const save = !lesson
  const { shades, history } = state
  // A stroke needs the shading as it is at the press, before React re-renders.
  const current = useRef(state)
  current.current = state
  // The open stroke and the history before it: the whole stroke is one step.
  const stroke = useRef<{ stroke: Stroke; history: ShadeHistory } | null>(null)

  const update = useCallback((next: SavedShading) => {
    current.current = next
    setState(next)
  }, [])

  useEffect(() => {
    if (save) saveShading(puzzle.id, state)
  }, [save, puzzle.id, state])

  // Checkpoints set, reverted or kept go through the calls below; any other
  // change to their number (line undo/redo, Restart, a save that lost some)
  // is matched here, so there is always one snapshot per open checkpoint.
  useEffect(() => {
    const s = current.current
    const checkpoints = alignShadeCheckpoints(s.checkpoints, level, { shades: s.shades, history: s.history })
    if (checkpoints !== s.checkpoints) update({ ...s, checkpoints })
  }, [level, update])

  const painter = useMemo<CellPainter>(
    () => ({
      start: (cell) => {
        const { shades, history } = current.current
        const s = startStroke(shades, cell)
        stroke.current = s && { stroke: s.stroke, history }
        if (s) update({ ...current.current, shades: s.shades, history: recordShades(history, shades, s.shades) })
        return s?.stroke.shade ?? null
      },
      extend: (cells) => {
        const open = stroke.current
        if (!open) return
        const next = extendStroke(current.current.shades, open.stroke, cells)
        update({ ...current.current, shades: next, history: recordShades(open.history, open.stroke.before, next) })
      },
      cancel: () => {
        const open = stroke.current
        if (open) update({ ...current.current, shades: cancelStroke(open.stroke), history: open.history })
        stroke.current = null
      },
    }),
    [update],
  )

  const step = useCallback(
    (move: typeof undoShades) => {
      stroke.current = null
      const r = move(current.current.shades, current.current.history)
      if (r) update({ ...current.current, ...r })
    },
    [update],
  )

  return {
    shades,
    any: hasShades(shades),
    /** Taps and drags paint cells. */
    on,
    toggle: useCallback(() => setOn((v) => !v), []),
    painter,
    /** Clears every cell, as one step Undo can take back. */
    clearAll: useCallback(() => {
      stroke.current = null
      const { shades, history } = current.current
      const none = noShades(shades.length)
      update({ ...current.current, shades: none, history: recordShades(history, shades, none) })
    }, [update]),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo: useCallback(() => step(undoShades), [step]),
    redo: useCallback(() => step(redoShades), [step]),
    /** Clears for good, history and checkpoint snapshots too (Restart). */
    clear: useCallback(() => {
      stroke.current = null
      update({ shades: noShades(puzzle.width * puzzle.height), history: emptyShadeHistory(), checkpoints: [] })
    }, [puzzle, update]),
    /** Remembers the shading and its history for a new checkpoint. */
    checkpoint: useCallback(() => {
      stroke.current = null
      const { shades, history, checkpoints } = current.current
      update({ shades, history, checkpoints: pushShadeCheckpoint(checkpoints, { shades, history }) })
    }, [update]),
    /** Puts back the shading and its history from the latest checkpoint (Revert). */
    revert: useCallback(() => {
      stroke.current = null
      const r = revertShadeCheckpoint(current.current.checkpoints)
      if (r) update({ ...r.restored, checkpoints: r.stack })
    }, [update]),
    /** Drops the latest checkpoint's snapshot, keeping the shading as it is (Keep). */
    keep: useCallback(() => {
      stroke.current = null
      update({ ...current.current, checkpoints: keepShadeCheckpoint(current.current.checkpoints) })
    }, [update]),
  }
}
