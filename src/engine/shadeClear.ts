import { hasShades, setShades, shadeCell, type Shade } from './shading'

/** Shading plus what one "Clear" took away, so a single tap brings it back. */
export interface Shading {
  shades: Shade[]
  /** The shading before the last clear, until a cell is painted again. */
  cleared: Shade[] | null
}

export const shadingOf = (shades: Shade[]): Shading => ({ shades, cleared: null })

/** Clears every cell, remembering what was there. */
export function clearShading(s: Shading): Shading {
  if (!hasShades(s.shades)) return s
  return { shades: s.shades.map(() => 0 as Shade), cleared: s.shades }
}

/** Puts back what the last clear took away. */
export function restoreShading(s: Shading): Shading {
  return s.cleared ? { shades: s.cleared, cleared: null } : s
}

/** Paints one cell; the cleared shading can no longer come back. */
export function paintShading(s: Shading, cell: number): Shading {
  const shades = shadeCell(s.shades, cell)
  return shades === s.shades ? s : { shades, cleared: null }
}

/** Sets many cells to one shade; like a paint, it ends any Bring back if anything changed. */
export function paintCells(s: Shading, cells: number[], shade: Shade): Shading {
  const shades = setShades(s.shades, cells, shade)
  return shades === s.shades ? s : { shades, cleared: null }
}
