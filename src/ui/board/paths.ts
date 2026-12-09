/** SVG path data for a board, in board units (one unit is one cell). */
import { edgeInfo } from '../../engine/board'
import type { Mark } from '../../engine/puzzle'
import type { Pt } from './view'

export function edgeMidpoint(w: number, h: number, edge: number): Pt {
  const { dir, x, y } = edgeInfo(w, h, edge)
  return dir === 'h' ? { x: x + 0.5, y } : { x, y: y + 0.5 }
}

export function linePath(w: number, h: number, marks: Mark[], want: Mark): string {
  let d = ''
  for (let e = 0; e < marks.length; e++) {
    if (marks[e] !== want) continue
    if (want === 1) {
      const { dir, x, y } = edgeInfo(w, h, e)
      d += dir === 'h' ? `M${x} ${y}h1` : `M${x} ${y}v1`
    } else {
      const { x: cx, y: cy } = edgeMidpoint(w, h, e)
      const r = 0.09
      d += `M${cx - r} ${cy - r}l${2 * r} ${2 * r}M${cx + r} ${cy - r}l${-2 * r} ${2 * r}`
    }
  }
  return d
}

/** Every dot, or every `step`-th one (the last row and column always show). */
export function dotPath(w: number, h: number, step = 1): string {
  const at = (n: number) => [...Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step), ...(n % step ? [n] : [])]
  let d = ''
  for (const y of at(h)) for (const x of at(w)) d += `M${x} ${y}h0`
  return d
}
