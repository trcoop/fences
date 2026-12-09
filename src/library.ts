import { DIFFICULTIES, type Difficulty } from './engine/difficulty'
import { MAX_SIZE, MIN_SIZE } from './engine/generate'
import type { Puzzle } from './engine/puzzle'
import { migrateLevels } from './migrate'
import { removeGame } from './storage'

/**
 * The player's generated puzzles. The in-memory list is the source of truth;
 * saving is best effort, so a full or blocked storage never stops play.
 */
const KEY = 'fences:v1:generated'

// Saved difficulties must be renamed before anything reads them.
migrateLevels()
let list: Puzzle[] = load()
const listeners = new Set<() => void>()

function isPuzzle(v: unknown): v is Puzzle {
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

function load(): Puzzle[] {
  try {
    const raw = localStorage.getItem(KEY)
    const d: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(d) ? d.filter(isPuzzle) : []
  } catch {
    return []
  }
}

function commit(next: Puzzle[]) {
  list = next
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage full or blocked: the puzzle stays playable this session.
  }
  for (const l of listeners) l()
}

export const generatedPuzzles = () => list

export function subscribeGenerated(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Newest first; a puzzle that's already there (same id) isn't added twice. */
export function addGenerated(p: Puzzle) {
  if (!list.some((q) => q.id === p.id)) commit([p, ...list])
}

/** Removes one or several puzzles, with their progress. Best times are kept. */
export function deleteGenerated(ids: string | string[]) {
  const gone = new Set(typeof ids === 'string' ? [ids] : ids)
  commit(list.filter((p) => !gone.has(p.id)))
  for (const id of gone) removeGame(id)
}
