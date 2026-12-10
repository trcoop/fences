import { addDays, dateKey } from './engine/calendar'
import { dailyDateOf } from './engine/daily'
import { DIFFICULTIES, type Difficulty } from './engine/difficulty'
import { PREFIX, read, write } from './storage'

/**
 * Lifetime stats, recorded when a puzzle is solved. Each puzzle counts once
 * (by id), however often it is restarted and solved again.
 */
const KEY = `${PREFIX}stats`

type ByLevel = Record<Difficulty, number>

export interface Stats {
  /** Puzzles already counted. */
  ids: string[]
  solved: ByLevel
  /** Solved without any hint. */
  clean: ByLevel
  /** Time on fully timed solves. */
  ms: number
  /** Dates (YYYY-MM-DD) with at least one of that day's dailies solved that same day, ascending. */
  days: string[]
}

export interface Solve {
  id: string
  difficulty?: Difficulty
  ms: number
  /** The time covers the whole solve. */
  timed: boolean
  hinted: boolean
  /**
   * The date it was solved (recordSolve fills in today). A daily counts toward
   * the streak only when solved on its own day; seeded solves (no date) predate
   * the calendar, when a daily could only be played on its day.
   */
  on?: string
}

const zero = (): ByLevel => Object.fromEntries(DIFFICULTIES.map((d) => [d, 0])) as ByLevel
const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0)

function byLevel(v: unknown): ByLevel {
  const out = zero()
  if (v && typeof v === 'object') for (const d of DIFFICULTIES) out[d] = count((v as Record<string, unknown>)[d])
  return out
}

const strings = (v: unknown, ok: (s: string) => boolean) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && ok(s)) : [])
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Damaged parts read as empty; the rest is kept. */
export function loadStats(): Stats {
  let d: Record<string, unknown> = {}
  try {
    const v: unknown = JSON.parse(read(KEY) ?? '{}')
    if (v && typeof v === 'object' && !Array.isArray(v)) d = v as Record<string, unknown>
  } catch {
    // Damaged: start over.
  }
  const ms = typeof d.ms === 'number' && Number.isFinite(d.ms) && d.ms > 0 ? d.ms : 0
  return { ids: strings(d.ids, () => true), solved: byLevel(d.solved), clean: byLevel(d.clean), ms, days: [...new Set(strings(d.days, isDate))].sort() }
}

function add(s: Stats, solve: Solve): Stats {
  if (s.ids.includes(solve.id)) return s
  const next = { ...s, ids: [...s.ids, solve.id], solved: { ...s.solved }, clean: { ...s.clean } }
  if (solve.difficulty) {
    next.solved[solve.difficulty]++
    if (!solve.hinted) next.clean[solve.difficulty]++
  }
  if (solve.timed && Number.isFinite(solve.ms) && solve.ms > 0) next.ms += solve.ms
  const day = dailyDateOf(solve.id)
  if (day && (solve.on === undefined || solve.on === day) && !next.days.includes(day)) next.days = [...next.days, day].sort()
  return next
}

/** Counts a solved puzzle (once per id). */
export function recordSolve(solve: Solve): void {
  const s = loadStats()
  const next = add(s, { ...solve, on: solve.on ?? dateKey(new Date()) })
  if (next !== s) write(KEY, JSON.stringify(next))
}

/** Counts today as a day the app was opened: that is what a streak is made of. */
export function recordVisit(today: string): void {
  const s = loadStats()
  if (s.days.includes(today)) return
  write(KEY, JSON.stringify({ ...s, days: [...s.days, today].sort() }))
}

/**
 * The first time stats are read on a device, counts the puzzles already solved
 * there. `solved` is only called then.
 */
export function seedStats(solved: () => Solve[]): void {
  if (read(KEY) !== null) return
  write(KEY, JSON.stringify(solved().reduce(add, loadStats())))
}

const dayBefore = (date: string) => addDays(date, -1)
const dayAfter = (date: string) => addDays(date, 1)

/** Days in a row the app was opened: the run reaching today (or yesterday, while today is open), and the longest. */
export function streaks(days: string[], today: string): { current: number; best: number } {
  const set = new Set(days)
  const runFrom = (day: string) => {
    let n = 0
    for (let d = day; set.has(d); d = dayBefore(d)) n++
    return n
  }
  let best = 0
  for (const d of set) if (!set.has(dayAfter(d))) best = Math.max(best, runFrom(d))
  const current = set.has(today) ? runFrom(today) : runFrom(dayBefore(today))
  return { current, best }
}
