import { hasShades, noShades, type Shade } from './engine/shading'
import type { Puzzle } from './engine/puzzle'
import { read, shadeKey, write } from './storage'

/**
 * Inside/outside shading, saved per puzzle beside its progress as a compact
 * string ("0120..."). Kept apart from the game so it never touches undo,
 * checks or locks.
 */
export function loadShades(p: Puzzle): Shade[] {
  const cells = p.width * p.height
  const raw = read(shadeKey(p.id))
  if (raw === null || raw.length !== cells || !/^[012]*$/.test(raw)) return noShades(cells)
  return Array.from(raw, Number) as Shade[]
}

export function saveShades(id: string, shades: Shade[]): void {
  if (hasShades(shades)) write(shadeKey(id), shades.join(''))
  else
    try {
      localStorage.removeItem(shadeKey(id))
    } catch {
      // Nothing to do.
    }
}
