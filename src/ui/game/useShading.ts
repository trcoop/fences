import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { clearShading, restoreShading, shadingOf, type Shading } from '../../engine/shadeClear'
import { cancelStroke, extendStroke, startStroke, type Stroke } from '../../engine/shadeStroke'
import { hasShades, noShades } from '../../engine/shading'
import { loadShades, saveShades } from '../../shadeStore'
import type { CellPainter } from '../board/painter'

/**
 * Inside/outside shading and whether taps paint cells instead of edges.
 * Saved with the puzzle; not part of undo (see the design doc).
 */
export function useShading(puzzle: Puzzle) {
  const [state, setState] = useState(() => shadingOf(loadShades(puzzle)))
  const [on, setOn] = useState(false)
  const { shades } = state
  // A stroke needs the shading as it is at the press, before React re-renders.
  const current = useRef(state)
  current.current = state
  const stroke = useRef<Stroke | null>(null)

  const update = useCallback((next: Shading) => {
    current.current = next
    setState(next)
  }, [])

  useEffect(() => saveShades(puzzle.id, shades), [puzzle.id, shades])

  const painter = useMemo<CellPainter>(
    () => ({
      start: (cell) => {
        const s = startStroke(current.current, cell)
        stroke.current = s?.stroke ?? null
        if (s) update(s.shading)
        return s?.stroke.shade ?? null
      },
      extend: (cells) => {
        if (stroke.current) update(extendStroke(current.current, stroke.current, cells))
      },
      cancel: () => {
        if (stroke.current) update(cancelStroke(stroke.current))
        stroke.current = null
      },
    }),
    [update],
  )

  return {
    shades,
    any: hasShades(shades),
    /** Taps and drags paint cells. */
    on,
    toggle: useCallback(() => setOn((v) => !v), []),
    painter,
    /** Clears every cell; `restore` brings them back until a cell is painted. */
    clearAll: useCallback(() => setState(clearShading), []),
    canRestore: state.cleared !== null,
    restore: useCallback(() => setState(restoreShading), []),
    /** Clears for good (Restart). */
    clear: useCallback(() => setState(shadingOf(noShades(puzzle.width * puzzle.height))), [puzzle]),
  }
}
