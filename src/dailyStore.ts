import { DIFFICULTIES } from './engine/difficulty'
import type { Puzzle } from './engine/puzzle'
import { PREFIX, read, removeGame, write } from './storage'
import { isPuzzle } from './validPuzzle'

/**
 * Today's daily puzzles, made on the device. Only one day is kept: when the
 * date changes, the old day's puzzles and their progress are dropped.
 */
const KEY = `${PREFIX}daily`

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

/** Today's puzzles in level order; rolls over (forgetting the old day) when the date has changed. */
export function loadDaily(today: string): Puzzle[] {
  const saved = readSaved()
  if (saved?.date === today) return saved.puzzles.sort((a, b) => rank(a) - rank(b))
  if (saved) for (const p of saved.puzzles) removeGame(p.id)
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
