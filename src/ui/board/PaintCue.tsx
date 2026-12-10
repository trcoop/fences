import type { Shade } from '../../engine/shading'

const TONE = ['clear', 'in', 'out'] as const

/**
 * A ring around the held cell while hold-and-drag painting is armed, in the
 * colour the stroke paints (dark for clear). Sits on the cell's border, so it
 * hides nothing.
 */
export function PaintCue({ w, cell, shade }: { w: number; cell: number; shade: Shade }) {
  const x = cell % w, y = Math.floor(cell / w)
  return <rect className={`paint-cue is-${TONE[shade]}`} x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.14} />
}
