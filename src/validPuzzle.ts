import { DIFFICULTIES, type Difficulty } from './engine/difficulty'
import { MAX_SIZE, MIN_SIZE } from './engine/generate'
import type { Puzzle } from './engine/puzzle'

/** True for a well-formed saved puzzle: id, size within limits, a level, and one clue (0-3 or none) per cell. */
export function isPuzzle(v: unknown): v is Puzzle {
  if (!v || typeof v !== 'object') return false
  const p = v as Record<string, unknown>
  const { width: w, height: h } = p
  return (
    typeof p.id === 'string' &&
    /^[\w-]+$/.test(p.id) &&
    Number.isInteger(w) &&
    Number.isInteger(h) &&
    (w as number) >= MIN_SIZE && (w as number) <= MAX_SIZE &&
    (h as number) >= MIN_SIZE && (h as number) <= MAX_SIZE &&
    DIFFICULTIES.includes(p.difficulty as Difficulty) &&
    Array.isArray(p.clues) &&
    p.clues.length === (w as number) * (h as number) &&
    p.clues.every((c) => c === null || c === 0 || c === 1 || c === 2 || c === 3)
  )
}
