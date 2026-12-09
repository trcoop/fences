import { useCallback, useEffect, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { hasShades, noShades, shadeCell, type Shade } from '../../engine/shading'
import { loadShades, saveShades } from '../../shadeStore'

/**
 * Inside/outside shading and whether taps paint cells instead of edges.
 * Saved with the puzzle; not part of undo (see the design doc).
 */
export function useShading(puzzle: Puzzle) {
  const [shades, setShades] = useState<Shade[]>(() => loadShades(puzzle))
  const [on, setOn] = useState(false)

  useEffect(() => saveShades(puzzle.id, shades), [puzzle.id, shades])

  return {
    shades,
    any: hasShades(shades),
    /** Taps paint cells. */
    on,
    toggle: useCallback(() => setOn((v) => !v), []),
    paint: useCallback((cell: number) => setShades((s) => shadeCell(s, cell)), []),
    clear: useCallback(() => setShades(noShades(puzzle.width * puzzle.height)), [puzzle]),
  }
}
