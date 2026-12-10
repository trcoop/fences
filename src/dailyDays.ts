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
