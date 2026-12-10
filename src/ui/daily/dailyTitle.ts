import { dailyDateOf, dateKey } from '../../engine/daily'
import type { Puzzle } from '../../engine/puzzle'
import { puzzleName } from '../meta'
import { shortDate } from './dayLabel'

/** "Daily Easy", with its day when it isn't today's; null for other puzzles. */
export function dailyTitle(p: Puzzle): string | null {
  const date = dailyDateOf(p.id)
  if (!date) return null
  return date === dateKey(new Date()) ? `Daily ${puzzleName(p)}` : `Daily ${puzzleName(p)}, ${shortDate(date)}`
}
