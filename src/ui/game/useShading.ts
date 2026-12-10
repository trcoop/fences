import { useCallback, useEffect, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { clearShading, paintShading, restoreShading, shadingOf } from '../../engine/shadeClear'
import { hasShades, noShades } from '../../engine/shading'
import { loadShades, saveShades } from '../../shadeStore'

/**
 * Inside/outside shading and whether taps paint cells instead of edges.
 * Saved with the puzzle; not part of undo (see the design doc).
 */
export function useShading(puzzle: Puzzle) {
  const [state, setState] = useState(() => shadingOf(loadShades(puzzle)))
  const [on, setOn] = useState(false)
  const { shades } = state

  useEffect(() => saveShades(puzzle.id, shades), [puzzle.id, shades])

  return {
    shades,
    any: hasShades(shades),
    /** Taps paint cells. */
    on,
    toggle: useCallback(() => setOn((v) => !v), []),
    paint: useCallback((cell: number) => setState((s) => paintShading(s, cell)), []),
    /** Clears every cell; `restore` brings them back until a cell is painted. */
    clearAll: useCallback(() => setState(clearShading), []),
    canRestore: state.cleared !== null,
    restore: useCallback(() => setState(restoreShading), []),
    /** Clears for good (Restart). */
    clear: useCallback(() => setState(shadingOf(noShades(puzzle.width * puzzle.height))), [puzzle]),
  }
}
