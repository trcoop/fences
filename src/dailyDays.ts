import { addDays } from './engine/calendar'
import { DAILY_SPECS, dailyId } from './engine/daily'
import type { Difficulty } from './engine/difficulty'
import type { Puzzle } from './engine/puzzle'
import type { Status } from './progress'

export type DayMark = 'all' | 'some' | 'none'

/** How much of a day's dailies is solved, from the ids counted in stats. */
export function dayMark(date: string, solvedIds: ReadonlySet<string>): DayMark {
  const n = DAILY_SPECS.filter((s) => solvedIds.has(dailyId(date, s.difficulty))).length
  return n === DAILY_SPECS.length ? 'all' : n > 0 ? 'some' : 'none'
}

/**
 * One level of a day: its saved puzzle's status if it has one; otherwise solved
 * if stats counted it (its save was let go), else new.
 */
export function levelStatus(date: string, d: Difficulty, puzzles: Puzzle[], solvedIds: ReadonlySet<string>, statusOf: (p: Puzzle) => Status): Status {
  const id = dailyId(date, d)
  const p = puzzles.find((q) => q.id === id)
  if (p) {
    const s = statusOf(p)
    return s === 'new' && solvedIds.has(id) ? 'solved' : s
  }
  return solvedIds.has(id) ? 'solved' : 'new'
}

/** Where Next goes after a daily: another level, or nothing left up to today. */
export type DailyNext = { date: string; difficulty: Difficulty } | null

/**
 * After solving (or leaving) `date`'s `difficulty` daily: the next unsolved
 * level of the same day, else the first unsolved level of the following days,
 * up to `today`. Null when everything up to today is solved.
 */
export function nextDaily(date: string, difficulty: Difficulty, today: string, isSolved: (date: string, d: Difficulty) => boolean): DailyNext {
  const levels = DAILY_SPECS.map((s) => s.difficulty)
  const later = levels.slice(levels.indexOf(difficulty) + 1).find((d) => !isSolved(date, d))
  if (later) return { date, difficulty: later }
  for (let day = addDays(date, 1); day <= today; day = addDays(day, 1)) {
    const d = levels.find((l) => !isSolved(day, l))
    if (d) return { date: day, difficulty: d }
  }
  return null
}
