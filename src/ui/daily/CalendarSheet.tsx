import { useMemo, useState } from 'react'
import { monthOf, type Month } from '../../engine/calendar'
import { DAILY_SPECS, dailyId } from '../../engine/daily'
import { dayMark, levelStatus } from '../../dailyDays'
import type { Puzzle } from '../../engine/puzzle'
import { puzzleStatus } from '../../progress'
import { loadStats } from '../../stats'
import { loadGame } from '../../storage'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import type { DailyState } from './dailyMaker'
import { DayLevels, type DayLevel } from './DayLevels'
import { weekStart } from './dayLabel'
import { MonthGrid } from './MonthGrid'
import { useDayPicker } from './useDayPicker'

function statusOf(p: Puzzle) {
  const { game, solved } = loadGame(p)
  return puzzleStatus(p, game.marks, solved)
}

interface Props {
  daily: DailyState
  /** Opens on this day's levels instead of the month. */
  initialDay?: string | null
  onOpen: (id: string) => void
  onClose: () => void
}

/** Any day's dailies since launch: pick a day, then a level. */
export function CalendarSheet({ daily, initialDay = null, onOpen, onClose }: Props) {
  const today = daily.date
  const [month, setMonth] = useState<Month>(() => monthOf(initialDay ?? today))
  const [day, setDay] = useState<string | null>(initialDay)
  const { pick, making, failed } = useDayPicker(onOpen)
  const solvedIds = useMemo(() => new Set(loadStats().ids), [])
  const first = useMemo(weekStart, [])
  const puzzles = useMemo(() => [...daily.puzzles, ...daily.past], [daily])

  const levels = useMemo((): DayLevel[] => {
    if (!day) return []
    return DAILY_SPECS.map((spec) => {
      const puzzle = puzzles.find((p) => p.id === dailyId(day, spec.difficulty))
      const status = levelStatus(day, spec.difficulty, puzzles, solvedIds, statusOf)
      return { spec, puzzle, marks: puzzle ? loadGame(puzzle).game.marks : [], status }
    })
  }, [day, puzzles, solvedIds])

  return (
    <Sheet
      label="Daily calendar"
      align="start"
      className="calendar-sheet"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Daily calendar</h2>
      {day ? (
        <DayLevels
          date={day}
          today={today}
          levels={levels}
          making={making}
          failed={failed}
          queued={day === today ? daily.making.map((d) => dailyId(today, d)) : []}
          onBack={() => setDay(null)}
          onPick={(spec, puzzle) => pick(day, spec, puzzle)}
        />
      ) : (
        <MonthGrid month={month} today={today} weekStart={first} markOf={(d) => dayMark(d, solvedIds)} onMonth={setMonth} onDay={setDay} />
      )}
    </Sheet>
  )
}
