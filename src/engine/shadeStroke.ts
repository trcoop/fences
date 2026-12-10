import { paintCells, type Shading } from './shadeClear'
import { nextShade, type Shade } from './shading'

/**
 * One press-and-drag in shading mode. The pressed cell takes its next shade as
 * a tap would; every cell dragged over then takes that same shade (clear too).
 */
export interface Stroke {
  /** The shading before the press, to put back if the stroke is called off. */
  before: Shading
  shade: Shade
}

/** Starts a stroke on `cell`, or returns null for a cell off the board. */
export function startStroke(s: Shading, cell: number): { stroke: Stroke; shading: Shading } | null {
  if (!Number.isInteger(cell) || cell < 0 || cell >= s.shades.length) return null
  const shade = nextShade(s.shades[cell])
  return { stroke: { before: s, shade }, shading: paintCells(s, [cell], shade) }
}

/** Carries the stroke's shade over more cells. */
export const extendStroke = (s: Shading, stroke: Stroke, cells: number[]): Shading => paintCells(s, cells, stroke.shade)

/** Calls the stroke off (a second finger came down to pinch): everything as before the press. */
export const cancelStroke = (stroke: Stroke): Shading => stroke.before
