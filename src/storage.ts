import { edgeCount } from './engine/board'
import { newGame, type GameState, type Move } from './engine/history'
import type { Mark, Puzzle } from './engine/puzzle'

/** Bump when the saved shape changes; older data is then ignored. */
const VERSION = 1
export const PREFIX = 'fences:v1:'
/** History kept in a save, tried in turn when storage is nearly full. */
const HISTORY_STEPS = [5000, 1000, 200, 50, 0]

export const storageKey = (id: string) => `${PREFIX}puzzle:${id}`
export const timerKey = (id: string) => `${PREFIX}time:${id}`
export const usesKey = (id: string) => `${PREFIX}uses:${id}`
export const shadeKey = (id: string) => `${PREFIX}shade:${id}`
/** A save that could not be read in full, kept as it was. */
export const backupKey = (id: string) => `${PREFIX}backup:${id}`
const LAST_KEY = `${PREFIX}last`

export interface SavedGame {
  game: GameState
  solved: boolean
}

export function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    // Storage full or blocked: keep playing, just unsaved.
    return false
  }
}

const isMark = (v: unknown): v is Mark => v === 0 || v === 1 || v === 2

const isMarks = (v: unknown, edges: number): v is Mark[] => Array.isArray(v) && v.length === edges && v.every(isMark)

/** Checkpoint snapshots are saved as compact strings ("0120..."). */
const encode = (marks: Mark[]) => marks.join('')
function decode(v: unknown, edges: number): Mark[] | null {
  if (typeof v !== 'string' || v.length !== edges || !/^[012]*$/.test(v)) return null
  return Array.from(v, Number) as Mark[]
}
function decodeAll(v: unknown, edges: number): Mark[][] | null {
  if (!Array.isArray(v)) return null
  const out = v.map((s) => decode(s, edges))
  return out.every((m) => m) ? (out as Mark[][]) : null
}

function readMove(v: unknown, edges: number): Move | null {
  if (!v || typeof v !== 'object') return null
  const m = v as Record<string, unknown>
  const ok =
    Array.isArray(m.edges) &&
    Array.isArray(m.from) &&
    Array.isArray(m.to) &&
    (m.edges.length > 0 || m.cp !== undefined || m.lock !== undefined) &&
    m.edges.length === m.from.length &&
    m.edges.length === m.to.length &&
    m.edges.every((e) => Number.isInteger(e) && e >= 0 && e < edges) &&
    m.from.every(isMark) &&
    m.to.every(isMark)
  if (!ok) return null
  const move: Move = { edges: m.edges as number[], from: m.from as Mark[], to: m.to as Mark[] }
  // Which marks were automatic crosses: needed to take them back later.
  if (Array.isArray(m.autos)) move.autos = move.edges.filter((e) => (m.autos as unknown[]).includes(e))
  const lock = decode(m.lock, edges)
  if (lock) move.lock = lock
  if (m.cp === undefined) return move
  if (m.cp === 'push') return { ...move, cp: 'push' }
  const snaps = decodeAll(m.snaps, edges)
  return m.cp === 'pop' && snaps && snaps.length > 0 ? { ...move, cp: 'pop', snaps } : null
}

function readMoves(v: unknown, edges: number): Move[] | null {
  if (!Array.isArray(v)) return null
  const out = v.map((m) => readMove(m, edges))
  return out.every((m) => m) ? (out as Move[]) : null
}

const writeMove = (m: Move) => ({ ...m, snaps: m.snaps?.map(encode), lock: m.lock && encode(m.lock) })

/**
 * A puzzle's saved game. A save that can't be read in full is first copied to
 * its backup key (the fresh game saves over it next), and its marks are kept
 * whenever they still fit the board; only the history around them is dropped.
 */
export function loadGame(p: Puzzle): SavedGame {
  const edges = edgeCount(p.width, p.height)
  const raw = read(storageKey(p.id))
  if (!raw) return { game: newGame(edges), solved: false }
  const d = parse(raw)
  const full = d && readFull(d, edges)
  if (full) return full
  write(backupKey(p.id), raw)
  return d ? readMarks(d, edges) : { game: newGame(edges), solved: false }
}

function parse(raw: string): Record<string, unknown> | null {
  try {
    const d: unknown = JSON.parse(raw)
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** The whole save, or null if any part of it is damaged or from another version. */
function readFull(d: Record<string, unknown>, edges: number): SavedGame | null {
  if (d.v !== VERSION || !isMarks(d.marks, edges)) return null
  const past = readMoves(d.past, edges)
  const future = readMoves(d.future, edges)
  if (!past || !future) return null
  // Saves from before checkpoints existed have none.
  const checkpoints = d.checkpoints === undefined ? [] : decodeAll(d.checkpoints, edges)
  // Damaged checkpoints: keep the marks, drop checkpoints and the history that refers to them.
  if (!checkpoints) return { game: { ...newGame(edges), marks: d.marks }, solved: d.solved === true }
  const locked = decode(d.locked, edges)
  return { game: { marks: d.marks, past, future, checkpoints, ...(locked && { locked }) }, solved: d.solved === true }
}

/** What can be kept of a damaged save: the marks, and checkpoints and lock if they read; no history. */
function readMarks(d: Record<string, unknown>, edges: number): SavedGame {
  if (!isMarks(d.marks, edges)) return { game: newGame(edges), solved: false }
  const checkpoints = (d.checkpoints !== undefined && decodeAll(d.checkpoints, edges)) || []
  const locked = decode(d.locked, edges)
  return { game: { ...newGame(edges), marks: d.marks, checkpoints, ...(locked && { locked }) }, solved: d.solved === true }
}

function serialize(game: GameState, solved: boolean, maxHistory: number): string {
  // Not slice(-0): that would keep everything.
  const past = game.past.length > maxHistory ? game.past.slice(game.past.length - maxHistory) : game.past
  const future = game.future.slice(0, maxHistory)
  return JSON.stringify({
    v: VERSION,
    marks: game.marks,
    past: past.map(writeMove),
    future: future.map(writeMove),
    checkpoints: game.checkpoints.map(encode),
    locked: game.locked && encode(game.locked),
    solved,
  })
}

/**
 * Saves a game; false if it could not be written. If storage is nearly full,
 * the board is kept with less history rather than not at all. A board that
 * doesn't fit the puzzle (another puzzle's game) is never written. Without
 * `shrink`, only the whole history is tried.
 */
export function saveGame(p: Puzzle, game: GameState, solved: boolean, shrink = true): boolean {
  if (game.marks.length !== edgeCount(p.width, p.height)) return false
  return (shrink ? HISTORY_STEPS : HISTORY_STEPS.slice(0, 1)).some((max) => write(storageKey(p.id), serialize(game, solved, max)))
}

/** Forgets a puzzle's progress (and that it was the last one played). */
export function removeGame(id: string): void {
  try {
    localStorage.removeItem(storageKey(id))
    localStorage.removeItem(timerKey(id))
    localStorage.removeItem(usesKey(id))
    localStorage.removeItem(shadeKey(id))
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
