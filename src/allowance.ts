import type { Puzzle } from './engine/puzzle'
import { read, usesKey, write } from './storage'

/**
 * How much help each puzzle allows. Beginner is unlimited; other levels stop
 * when it runs out. `extra` is room for top-ups (say, a purchase) later.
 */
export const WRONG_CHECKS = 3
/** [largest board area, hints]. */
const HINTS: [number, number][] = [[49, 3], [100, 4], [225, 5], [625, 7], [Infinity, 10]]

export interface Uses {
  hints: number
  /** Wrong checks (correct ones are free). */
  checks: number
  /** The last hint paid for and the last board found wrong: asking again is free. */
  lastHint: string
  lastWrong: string
  extra: { hints: number; checks: number }
  /** What was spent before the latest Restart, in case it is undone. */
  restart?: { floor: number; hints: number; checks: number }
}

export const NO_USES: Uses = { hints: 0, checks: 0, lastHint: '', lastWrong: '', extra: { hints: 0, checks: 0 } }

const unlimited = (p: Puzzle) => p.difficulty === 'beginner'

export function hintsLeft(p: Puzzle, u: Uses): number {
  if (unlimited(p)) return Infinity
  const base = HINTS.find(([area]) => p.width * p.height <= area)![1]
  return Math.max(0, base + u.extra.hints - u.hints)
}

export const checksLeft = (p: Puzzle, u: Uses): number =>
  unlimited(p) ? Infinity : Math.max(0, WRONG_CHECKS + u.extra.checks - u.checks)

/** Pays for the hint identified by `sig`; null if none are left. */
export function takeHint(p: Puzzle, u: Uses, sig: string): Uses | null {
  if (unlimited(p) || sig === u.lastHint) return u
  return hintsLeft(p, u) > 0 ? { ...u, hints: u.hints + 1, lastHint: sig } : null
}

export function takeCheck(p: Puzzle, u: Uses, correct: boolean, board: string): Uses {
  if (unlimited(p) || correct || board === u.lastWrong) return u
  return { ...u, checks: u.checks + 1, lastWrong: board }
}

/** Restart gives everything back. `floor` is the history length including the Restart. */
export const restartUses = (u: Uses, floor: number): Uses => ({
  ...NO_USES,
  extra: u.extra,
  restart: { floor, hints: u.hints, checks: u.checks },
})

/** Undoing past a Restart brings back what had been spent before it. */
export function afterUndo(u: Uses, historyLength: number, canRedo: boolean): Uses {
  const r = u.restart
  if (!r || !canRedo || historyLength >= r.floor) return u
  return { ...u, hints: Math.max(u.hints, r.hints), checks: Math.max(u.checks, r.checks), restart: undefined }
}

export function loadUses(id: string): Uses {
  try {
    const d = JSON.parse(read(usesKey(id)) ?? 'null') as Partial<Uses> | null
    if (d && Number.isFinite(d.hints) && Number.isFinite(d.checks)) return { ...NO_USES, ...d }
  } catch {
    // Damaged: start over.
  }
  return NO_USES
}

export const saveUses = (id: string, u: Uses) => void write(usesKey(id), JSON.stringify(u))
