import { useMemo } from 'react'
import type { Mark, Puzzle } from '../engine/puzzle'
import { linePath } from './Board'
import type { Size, View } from './view'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  view: View
  vp: Size
  onMove: (centre: { x: number; y: number }) => void
}

const MAX = 112

/** Small overview of the whole board with the visible area outlined. Tap or drag to move. */
export function Minimap({ puzzle, marks, view, vp, onMove }: Props) {
  const { width: w, height: h } = puzzle
  const k = MAX / Math.max(w, h)
  const lines = useMemo(() => linePath(w, h, marks, 1), [w, h, marks])

  const x0 = Math.max(0, -view.tx / view.s)
  const y0 = Math.max(0, -view.ty / view.s)
  const x1 = Math.min(w, (vp.w - view.tx) / view.s)
  const y1 = Math.min(h, (vp.h - view.ty) / view.s)

  const handle = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation()
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect()
    onMove({ x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h })
  }

  return (
    <svg
      className="minimap"
      width={w * k}
      height={h * k}
      viewBox={`0 0 ${w} ${h}`}
      onPointerDown={handle}
      onPointerMove={handle}
      onPointerUp={(e) => e.stopPropagation()}
      aria-label="Board overview"
    >
      <rect className="mm-bg" x={0} y={0} width={w} height={h} />
      <path className="mm-lines" d={lines} />
      <rect className="mm-view" x={x0} y={y0} width={Math.max(0, x1 - x0)} height={Math.max(0, y1 - y0)} rx={0.3} />
    </svg>
  )
}
