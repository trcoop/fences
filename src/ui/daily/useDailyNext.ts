import { useMemo } from 'react'
import { levelStatus, nextDaily } from '../../dailyDays'
import { DAILY_SPECS, dailyDateOf, dailyId, dateKey } from '../../engine/daily'
import { DIFFICULTY_LABEL, type Difficulty } from '../../engine/difficulty'
import type { Puzzle } from '../../engine/puzzle'
import { puzzleStatus } from '../../progress'
import { loadStats } from '../../stats'
import { loadGame } from '../../storage'
import { shortDate } from './dayLabel'
import { useDaily } from './useDaily'
import { useDayPicker } from './useDayPicker'

export interface DailyNextOffer {
  /** "Daily Easy" or "Daily Easy, 3 Dec"; null when every daily up to today is solved. */
  upNext: string | null
  /** Being made on the device. */
  busy: boolean
  failed: boolean
  go: () => void
}

const statusOf = (p: Puzzle) => {
  const { game, solved } = loadGame(p)
  return puzzleStatus(p, game.marks, solved)
}

/**
 * For a daily's win sheet: the next unsolved level of the same day, then of
 * the following days up to today. Null for other puzzles. Worked out when
 * `ready` (the puzzle is solved), so the solve just made counts.
 */
export function useDailyNext(puzzle: Puzzle, ready: boolean, onOpen: (id: string) => void): DailyNextOffer | null {
  const daily = useDaily(false)
  const { pick, making, failed } = useDayPicker(onOpen)
  const date = dailyDateOf(puzzle.id)

  const target = useMemo(() => {
    if (!date || !puzzle.difficulty || !ready) return null
    const today = dateKey(new Date())
    const puzzles = [...daily.puzzles, ...daily.past]
    const ids = new Set(loadStats().ids)
    const isSolved = (day: string, d: Difficulty) => levelStatus(day, d, puzzles, ids, statusOf) === 'solved'
    return { next: nextDaily(date, puzzle.difficulty, today, isSolved), today, puzzles }
  }, [date, puzzle.difficulty, ready, daily])

  if (!date || !target) return null
  const { next, today, puzzles } = target
  if (!next) return { upNext: null, busy: false, failed: false, go: () => {} }
  const id = dailyId(next.date, next.difficulty)
  const spec = DAILY_SPECS.find((s) => s.difficulty === next.difficulty)!
  const label = `Daily ${DIFFICULTY_LABEL[next.difficulty]}${next.date === today ? '' : `, ${shortDate(next.date)}`}`
  return {
    upNext: label,
    busy: making === id,
    failed: failed === id,
    go: () => pick(next.date, spec, puzzles.find((p) => p.id === id)),
  }
}
