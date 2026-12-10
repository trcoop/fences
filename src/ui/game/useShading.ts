import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { emptyShadeHistory, recordShades, redoShades, undoShades, type ShadeHistory } from '../../engine/shadeHistory'
import { cancelStroke, extendStroke, startStroke, type Stroke } from '../../engine/shadeStroke'
import { hasShades, noShades } from '../../engine/shading'
import { loadShading, saveShading, type SavedShading } from '../../shadeStore'
import type { CellPainter } from '../board/painter'

/**
 * Inside/outside shading, whether taps paint cells instead of edges, and
 * shading's own undo/redo (apart from the line history; see the design doc).
 * Saved with the puzzle.
 */
export function useShading(puzzle: Puzzle) {
  const [state, setState] = useState(() => loadShading(puzzle))
  const [on, setOn] = useState(false)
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

  useEffect(() => saveShading(puzzle.id, state), [puzzle.id, state])

  const painter = useMemo<CellPainter>(
    () => ({
      start: (cell) => {
        const { shades, history } = current.current
        const s = startStroke(shades, cell)
        stroke.current = s && { stroke: s.stroke, history }
        if (s) update({ shades: s.shades, history: recordShades(history, shades, s.shades) })
        return s?.stroke.shade ?? null
      },
      extend: (cells) => {
        const open = stroke.current
        if (!open) return
        const next = extendStroke(current.current.shades, open.stroke, cells)
        update({ shades: next, history: recordShades(open.history, open.stroke.before, next) })
      },
      cancel: () => {
        const open = stroke.current
        if (open) update({ shades: cancelStroke(open.stroke), history: open.history })
        stroke.current = null
      },
    }),
    [update],
  )

  const step = useCallback(
    (move: typeof undoShades) => {
      stroke.current = null
      const r = move(current.current.shades, current.current.history)
      if (r) update(r)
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
      update({ shades: none, history: recordShades(history, shades, none) })
    }, [update]),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo: useCallback(() => step(undoShades), [step]),
    redo: useCallback(() => step(redoShades), [step]),
    /** Clears for good, history too (Restart). */
    clear: useCallback(() => {
      stroke.current = null
      update({ shades: noShades(puzzle.width * puzzle.height), history: emptyShadeHistory() })
    }, [puzzle, update]),
  }
}
