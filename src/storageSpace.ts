import type { GameState } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { PREFIX, saveGame } from './storage'

/** How much is saved: two bytes a character, keys included (how browsers count their ~5 MB). */
export function storageUse(): { bytes: number; keys: number } {
  let chars = 0, keys = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k === null) continue
      chars += k.length + (localStorage.getItem(k) ?? '').length
      keys++
    }
  } catch {
    return { bytes: 0, keys: 0 }
  }
  return { bytes: chars * 2, keys }
}

const SAVE = `${PREFIX}puzzle:`

/** Only what can go without losing anything played: a solved board's undo history, and boards never started. */
function tidied(raw: string): string | null | undefined {
  let d: Record<string, unknown>
  try {
    d = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return undefined
  }
  if (!d || typeof d !== 'object' || !Array.isArray(d.marks) || !Array.isArray(d.past) || !Array.isArray(d.future)) return undefined
  if (d.solved === true) return d.past.length || d.future.length ? JSON.stringify({ ...d, past: [], future: [] }) : undefined
  const untouched =
    d.marks.every((m) => m === 0) && !d.locked && (d.checkpoints === undefined || (Array.isArray(d.checkpoints) && d.checkpoints.length === 0))
  return untouched ? null : undefined
}

/**
 * Frees space without losing progress: drops the undo history of solved
 * puzzles and removes saves of boards never started. Started boards,
 * checkpoints, locks and backups are never touched. Returns bytes freed.
 */
export function tidyStorage(keep?: string): number {
  let freed = 0
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i) ?? '')
    for (const k of keys) {
      if (!k.startsWith(SAVE) || k === SAVE + keep) continue
      const raw = localStorage.getItem(k)
      if (raw === null) continue
      const next = tidied(raw)
      if (next === undefined) continue
      if (next === null) localStorage.removeItem(k)
      else localStorage.setItem(k, next)
      freed += (raw.length - (next?.length ?? -k.length)) * 2
    }
  } catch {
    // Blocked storage: nothing to free.
  }
  return freed
}

/**
 * Saves a game; when storage is full, tidies first so the whole history fits,
 * then falls back to saving with less history. False if nothing could be saved.
 */
export function saveOrTidy(p: Puzzle, game: GameState, solved: boolean): boolean {
  if (saveGame(p, game, solved, false)) return true
  tidyStorage(p.id)
  return saveGame(p, game, solved)
}
