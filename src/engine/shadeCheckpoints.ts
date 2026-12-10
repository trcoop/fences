import { emptyShadeHistory, parseShadeHistory, serializeShadeHistory, type ShadeMove } from './shadeHistory'
import type { Shade } from './shading'

/**
 * The shading (with its own undo/redo) as it was at each open checkpoint,
 * oldest first, kept beside the line checkpoint stack: one snapshot per
 * checkpoint level. Revert restores the top one; Keep drops it.
 */
export type ShadeSnapshot = ShadeMove
export type ShadeCheckpoints = ShadeSnapshot[]

export const pushShadeCheckpoint = (stack: ShadeCheckpoints, now: ShadeSnapshot): ShadeCheckpoints => [...stack, now]

/** Drops the top snapshot (Keep); the shading stays as it is. */
export const keepShadeCheckpoint = (stack: ShadeCheckpoints): ShadeCheckpoints => stack.slice(0, -1)

/** Drops the top snapshot and gives the shading it saved (Revert), or null when there is none. */
export function revertShadeCheckpoint(stack: ShadeCheckpoints): { stack: ShadeCheckpoints; restored: ShadeSnapshot } | null {
  const top = stack[stack.length - 1]
  return top ? { stack: stack.slice(0, -1), restored: top } : null
}

/**
 * Matches the stack to the number of open line checkpoints after anything
 * else changed it (line undo/redo of a checkpoint step, Restart, a save that
 * lost some): extra snapshots go, missing ones are the shading as it is now.
 * The same array when it already matches.
 */
export function alignShadeCheckpoints(stack: ShadeCheckpoints, level: number, now: ShadeSnapshot): ShadeCheckpoints {
  if (stack.length === level) return stack
  if (stack.length > level) return stack.slice(0, level)
  return [...stack, ...Array.from({ length: level - stack.length }, () => now)]
}

/* Stored as "shades:history" per snapshot (history as in shadeHistory), joined by "|". */
export const serializeShadeCheckpoints = (stack: ShadeCheckpoints): string =>
  stack.map((s) => `${s.shades.join('')}:${serializeShadeHistory(s.history)}`).join('|')

/** Reads stored snapshots for a board of `cells`; if any is damaged, none are kept. */
export function parseShadeCheckpoints(parts: string[], cells: number): ShadeCheckpoints {
  const stack: ShadeCheckpoints = []
  for (const part of parts) {
    const colon = part.indexOf(':')
    const shades = colon < 0 ? part : part.slice(0, colon)
    if (shades.length !== cells || !/^[012]*$/.test(shades)) return []
    const history = colon < 0 ? emptyShadeHistory() : parseShadeHistory(part.slice(colon + 1), cells)
    stack.push({ shades: Array.from(shades, Number) as Shade[], history })
  }
  return stack
}
