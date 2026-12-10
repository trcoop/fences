import { parseShadeCheckpoints, serializeShadeCheckpoints, type ShadeCheckpoints } from './engine/shadeCheckpoints'
import { emptyShadeHistory, hasShadeHistory, parseShadeHistory, serializeShadeHistory, type ShadeHistory } from './engine/shadeHistory'
import { hasShades, noShades, type Shade } from './engine/shading'
import type { Puzzle } from './engine/puzzle'
import { read, shadeKey, write } from './storage'

export interface SavedShading {
  shades: Shade[]
  history: ShadeHistory
  /** The shading at each open checkpoint, oldest first (engine/shadeCheckpoints). */
  checkpoints: ShadeCheckpoints
}

/**
 * Inside/outside shading and its own undo/redo, saved per puzzle beside its
 * progress as a compact string: "0120..." then, if there is any history or
 * any checkpoint snapshot, "|" and the history (engine/shadeHistory), then
 * "|" and each checkpoint snapshot. Kept apart from the game so it never
 * touches line undo, checks or locks. Older saves have no history or
 * snapshots; missing snapshots are filled in to match the open checkpoints.
 */
export function loadShading(p: Puzzle): SavedShading {
  const cells = p.width * p.height
  const [shades, history, ...snaps] = (read(shadeKey(p.id)) ?? '').split('|')
  if (shades.length !== cells || !/^[012]*$/.test(shades)) return { shades: noShades(cells), history: emptyShadeHistory(), checkpoints: [] }
  return {
    shades: Array.from(shades, Number) as Shade[],
    history: history === undefined ? emptyShadeHistory() : parseShadeHistory(history, cells),
    checkpoints: parseShadeCheckpoints(snaps, cells),
  }
}

export function saveShading(id: string, { shades, history, checkpoints }: SavedShading): void {
  const key = shadeKey(id)
  if (hasShadeHistory(history) || checkpoints.length) {
    const snaps = checkpoints.length ? `|${serializeShadeCheckpoints(checkpoints)}` : ''
    // Storage nearly full: keep the shading without its history and snapshots rather than nothing.
    if (write(key, `${shades.join('')}|${serializeShadeHistory(history)}${snaps}`)) return
  }
  if (hasShades(shades)) write(key, shades.join(''))
  else
    try {
      localStorage.removeItem(key)
    } catch {
      // Nothing to do.
    }
}
