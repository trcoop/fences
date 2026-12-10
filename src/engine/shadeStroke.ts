import { nextShade, setShades, type Shade } from './shading'

/**
 * One press-and-drag in shading mode. The pressed cell takes its next shade as
 * a tap would; every cell dragged over then takes that same shade (clear too).
 */
export interface Stroke {
  /** The shading before the press, to put back if the stroke is called off. */
  before: Shade[]
  shade: Shade
}

/** Starts a stroke on `cell`, or returns null for a cell off the board. */
export function startStroke(shades: Shade[], cell: number): { stroke: Stroke; shades: Shade[] } | null {
  if (!Number.isInteger(cell) || cell < 0 || cell >= shades.length) return null
  const shade = nextShade(shades[cell])
  return { stroke: { before: shades, shade }, shades: setShades(shades, [cell], shade) }
}

/** Carries the stroke's shade over more cells. */
export const extendStroke = (shades: Shade[], stroke: Stroke, cells: number[]): Shade[] => setShades(shades, cells, stroke.shade)

/** Calls the stroke off (a second finger came down to pinch): everything as before the press. */
export const cancelStroke = (stroke: Stroke): Shade[] => stroke.before
