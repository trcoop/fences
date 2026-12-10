import { dailyDateOf } from './engine/daily'
import { DIFFICULTIES } from './engine/difficulty'
import type { Puzzle } from './engine/puzzle'
import { puzzleStatus } from './progress'
import { loadGame, PREFIX, read, removeGame, write } from './storage'
import { isPuzzle } from './validPuzzle'

/**
 * Daily puzzles, made on the device from a date seed. Today's are kept in one
 * slot; earlier days' are kept only while started or solved (an untouched one
 * costs nothing: it comes back from its seed). When the date changes, the old
 * day's untouched puzzles are dropped and the rest move to the past days.
 */
const KEY = `${PREFIX}daily`
const PAST_KEY = `${PREFIX}daily-past`

/** Solved past puzzles kept with their marks; older ones still show as solved (from stats). */
export const MAX_SOLVED_PAST = 60

interface Saved {
  date: string
  puzzles: Puzzle[]
}

function readSaved(): Saved | null {
  try {
    const d = JSON.parse(read(KEY) ?? 'null') as Partial<Saved> | null
    if (!d || typeof d.date !== 'string' || !Array.isArray(d.puzzles)) return null
    return { date: d.date, puzzles: d.puzzles.filter(isPuzzle) }
  } catch {
    return null
  }
}

const rank = (p: Puzzle) => DIFFICULTIES.indexOf(p.difficulty!)
const dateOf = (p: Puzzle) => dailyDateOf(p.id) ?? ''
const byDateAndLevel = (a: Puzzle, b: Puzzle) => dateOf(a).localeCompare(dateOf(b)) || rank(a) - rank(b)

function statusOf(p: Puzzle) {
  const { game, solved } = loadGame(p)
  return puzzleStatus(p, game.marks, solved)
}

/** Earlier days' started or solved puzzles, oldest first. */
export function loadPastDaily(): Puzzle[] {
  try {
    const v: unknown = JSON.parse(read(PAST_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((p): p is Puzzle => isPuzzle(p) && dailyDateOf(p.id) !== null).sort(byDateAndLevel) : []
  } catch {
    return []
  }
}

const savePast = (ps: Puzzle[]) => write(PAST_KEY, JSON.stringify(ps.sort(byDateAndLevel)))

/** Adds an earlier day's puzzle (made to be played), once. */
export function addPastDaily(p: Puzzle, today: string): void {
  const date = dailyDateOf(p.id)
  if (!date || date >= today) return
  const past = loadPastDaily()
  if (past.some((q) => q.id === p.id)) return
  savePast([...past, p])
}

/**
 * Drops past puzzles never started (except `keep`, the one being opened) and
 * all but the newest MAX_SOLVED_PAST solved ones. Started ones always stay.
 */
export function prunePastDaily(keep?: string): void {
  const past = loadPastDaily()
  const status = new Map(past.map((p) => [p.id, p.id === keep ? 'progress' : statusOf(p)]))
  const solved = past.filter((p) => status.get(p.id) === 'solved')
  const tooOld = new Set(solved.slice(0, Math.max(0, solved.length - MAX_SOLVED_PAST)).map((p) => p.id))
  const kept = past.filter((p) => status.get(p.id) !== 'new' && !tooOld.has(p.id))
  if (kept.length === past.length) return
  for (const p of past) if (!kept.includes(p)) removeGame(p.id)
  savePast(kept)
}

/** Today's puzzles in level order; on a new day the old day's played puzzles move to the past ones. */
export function loadDaily(today: string): Puzzle[] {
  const saved = readSaved()
  if (saved?.date === today) return saved.puzzles.sort((a, b) => rank(a) - rank(b))
  if (saved) {
    const played = saved.puzzles.filter((p) => statusOf(p) !== 'new')
    for (const p of saved.puzzles) if (!played.includes(p)) removeGame(p.id)
    for (const p of played) addPastDaily(p, today)
  }
  write(KEY, JSON.stringify({ date: today, puzzles: [] }))
  return []
}

/** Adds one of `date`'s puzzles, unless that day is over or it's already there. */
export function addDaily(date: string, p: Puzzle): void {
  const saved = readSaved()
  if (saved && saved.date !== date) {
    if (saved.date > date) return
    loadDaily(date)
  }
  const puzzles = loadDaily(date)
  if (puzzles.some((q) => q.id === p.id)) return
  write(KEY, JSON.stringify({ date, puzzles: [...puzzles, p] }))
}
