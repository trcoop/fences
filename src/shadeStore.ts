import { emptyShadeHistory, hasShadeHistory, parseShadeHistory, serializeShadeHistory, type ShadeHistory } from './engine/shadeHistory'
import { hasShades, noShades, type Shade } from './engine/shading'
import type { Puzzle } from './engine/puzzle'
import { read, shadeKey, write } from './storage'

export interface SavedShading {
  shades: Shade[]
  history: ShadeHistory
}

/**
 * Inside/outside shading and its own undo/redo, saved per puzzle beside its
 * progress as a compact string: "0120..." then, if there is any history,
 * "|" and the history (engine/shadeHistory). Kept apart from the game so it
 * never touches line undo, checks or locks. Older saves have no history.
 */
export function loadShading(p: Puzzle): SavedShading {
  const cells = p.width * p.height
  const raw = read(shadeKey(p.id)) ?? ''
  const bar = raw.indexOf('|')
  const shades = bar < 0 ? raw : raw.slice(0, bar)
  if (shades.length !== cells || !/^[012]*$/.test(shades)) return { shades: noShades(cells), history: emptyShadeHistory() }
  return { shades: Array.from(shades, Number) as Shade[], history: bar < 0 ? emptyShadeHistory() : parseShadeHistory(raw.slice(bar + 1), cells) }
}

export function saveShading(id: string, { shades, history }: SavedShading): void {
  const key = shadeKey(id)
  if (hasShadeHistory(history)) {
    // Storage nearly full: keep the shading without its history rather than nothing.
    if (write(key, `${shades.join('')}|${serializeShadeHistory(history)}`)) return
  }
  if (hasShades(shades)) write(key, shades.join(''))
  else
    try {
      localStorage.removeItem(key)
    } catch {
      // Nothing to do.
    }
}
