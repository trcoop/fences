import { useMemo } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { linePath } from './paths'
import type { Size, View } from './view'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  view: View
  vp: Size
  /** Fades in while navigating. */
  shown: boolean
}

const MAX = 112

/** Small overview of the whole board with the visible area outlined. Shown only while
 * navigating (see Board), and never takes a touch: taps always reach the board. */
export function Minimap({ puzzle, marks, view, vp, shown }: Props) {
  const { width: w, height: h } = puzzle
  const k = MAX / Math.max(w, h)
  const lines = useMemo(() => linePath(w, h, marks, 1), [w, h, marks])

  const x0 = Math.max(0, -view.tx / view.s)
  const y0 = Math.max(0, -view.ty / view.s)
  const x1 = Math.min(w, (vp.w - view.tx) / view.s)
  const y1 = Math.min(h, (vp.h - view.ty) / view.s)

  return (
    <svg
      className={`minimap${shown ? ' is-shown' : ''}`}
      aria-hidden
      width={w * k}
      height={h * k}
      viewBox={`0 0 ${w} ${h}`}
      aria-label="Board overview"
    >
      <rect className="mm-bg" x={0} y={0} width={w} height={h} />
      <path className="mm-lines" d={lines} />
      <rect className="mm-view" x={x0} y={y0} width={Math.max(0, x1 - x0)} height={Math.max(0, y1 - y0)} rx={0.3} />
    </svg>
  )
}
