/**
 * The player's own notes on which cells lie inside or outside the loop: a
 * thinking aid only. Shading never affects checks, solving, locks or hints.
 */
export type Shade = 0 | 1 | 2

export const SHADE_INSIDE = 1
export const SHADE_OUTSIDE = 2

/** Tapping cycles inside -> outside -> clear. */
export const nextShade = (s: Shade): Shade => ((s + 1) % 3) as Shade

export const noShades = (cells: number): Shade[] => new Array<Shade>(cells).fill(0)

export const hasShades = (shades: Shade[]) => shades.some((s) => s !== 0)

/** A copy with one cell moved on to its next shade; off-board cells change nothing. */
export function shadeCell(shades: Shade[], cell: number): Shade[] {
  if (!Number.isInteger(cell) || cell < 0 || cell >= shades.length) return shades
  const next = shades.slice()
  next[cell] = nextShade(next[cell])
  return next
}

/** A copy with every listed cell set to `shade` (the same array if nothing changes). */
export function setShades(shades: Shade[], cells: number[], shade: Shade): Shade[] {
  let next: Shade[] | null = null
  for (const c of cells) {
    if (!Number.isInteger(c) || c < 0 || c >= shades.length || shades[c] === shade) continue
    next ??= shades.slice()
    next[c] = shade
  }
  return next ?? shades
}
