import { edgeCount } from './engine/board'
import { newGame, type GameState, type Move } from './engine/history'
import type { Mark, Puzzle } from './engine/puzzle'

/** Bump when the saved shape changes; older data is then ignored. */
const VERSION = 1
const PREFIX = 'fences:v1:'
const MAX_HISTORY = 5000

export const storageKey = (id: string) => `${PREFIX}puzzle:${id}`
const LAST_KEY = `${PREFIX}last`

export interface SavedGame {
  game: GameState
  solved: boolean
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage full or blocked: keep playing, just unsaved.
  }
}

const isMark = (v: unknown): v is Mark => v === 0 || v === 1 || v === 2

function isMove(v: unknown, edges: number): v is Move {
  if (!v || typeof v !== 'object') return false
  const m = v as Record<string, unknown>
  return (
    Array.isArray(m.edges) &&
    Array.isArray(m.from) &&
    Array.isArray(m.to) &&
    m.edges.length > 0 &&
    m.edges.length === m.from.length &&
    m.edges.length === m.to.length &&
    m.edges.every((e) => Number.isInteger(e) && e >= 0 && e < edges) &&
    m.from.every(isMark) &&
    m.to.every(isMark)
  )
}

export function loadGame(p: Puzzle): SavedGame {
  const edges = edgeCount(p.width, p.height)
  const fresh = { game: newGame(edges), solved: false }
  const raw = read(storageKey(p.id))
  if (!raw) return fresh
  try {
    const d = JSON.parse(raw) as Record<string, unknown> | null
    if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== VERSION) return fresh
    const { marks, past, future } = d
    if (!Array.isArray(marks) || marks.length !== edges || !marks.every(isMark)) return fresh
    if (!Array.isArray(past) || !past.every((m) => isMove(m, edges))) return fresh
    if (!Array.isArray(future) || !future.every((m) => isMove(m, edges))) return fresh
    return { game: { marks, past, future }, solved: d.solved === true }
  } catch {
    return fresh
  }
}

export function saveGame(p: Puzzle, game: GameState, solved: boolean): void {
  const past = game.past.length > MAX_HISTORY ? game.past.slice(-MAX_HISTORY) : game.past
  const future = game.future.slice(0, MAX_HISTORY)
  write(storageKey(p.id), JSON.stringify({ v: VERSION, marks: game.marks, past, future, solved }))
}

/** Forgets a puzzle's progress (and that it was the last one played). */
export function removeGame(id: string): void {
  try {
    localStorage.removeItem(storageKey(id))
    if (localStorage.getItem(LAST_KEY) === id) localStorage.removeItem(LAST_KEY)
  } catch {
    // Nothing to do.
  }
}

export function loadLastPuzzle(): string | null {
  return read(LAST_KEY)
}

export function saveLastPuzzle(id: string): void {
  write(LAST_KEY, id)
}
