import { DAILY_SPECS } from '../../engine/daily'
import { DIFFICULTY_LABEL } from '../../engine/difficulty'
import { ChevronIcon } from '../components/icons'
import { PuzzleCard } from '../list/PuzzleCard'
import { useGroupOpen } from '../list/useGroupOpen'
import type { PuzzleRow } from '../list/usePuzzleRows'
import type { DailyState } from './dailyMaker'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarEntry } from './CalendarEntry'
import { CalendarSheet } from './CalendarSheet'
import { dayLabel } from './dayLabel'
import { PendingCard } from './PendingCard'
import { dailyReturnDay, forgetDailyDay } from './dailyReturn'

/** Back from a daily: an earlier day reopens the calendar on it; today's keeps this group in view. */
function useReturnDay(today: string) {
  const [day] = useState(dailyReturnDay)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    forgetDailyDay()
    if (day === today) ref.current?.scrollIntoView({ block: 'nearest' })
    // Once, as the list appears.
  }, [])
  return { ref, pastDay: day !== null && day < today ? day : null }
}

interface Props {
  daily: DailyState
  /** Today's puzzles with their progress. */
  rows: PuzzleRow[]
  onOpen: (id: string) => void
}

/** Today's puzzles, one per level, the same for everyone, and the calendar for other days. Folds like the other groups. */
export function DailyGroup({ daily, rows, onOpen }: Props) {
  const solved = rows.filter((r) => r.status === 'solved').length
  const [open, toggle] = useGroupOpen('daily', true)
  const { ref, pastDay } = useReturnDay(daily.date)
  // The calendar, open on a day (an earlier day's game was just left) or on the month.
  const [calendar, setCalendar] = useState<{ day: string | null } | null>(() => (pastDay ? { day: pastDay } : null))
  return (
    <section className={`group daily${open ? ' is-open' : ''}`} ref={ref}>
      <h2 className="group-head">
        <button aria-expanded={open} aria-controls="group-daily" onClick={toggle}>
          <span className="group-title">Daily</span>
          <span className="group-count">
            {dayLabel(daily.date)} · {solved === DAILY_SPECS.length ? 'All solved' : `${solved} of ${DAILY_SPECS.length} solved`}
          </span>
          <ChevronIcon />
        </button>
      </h2>
      {open && (
        <ul className="cards" id="group-daily">
          {DAILY_SPECS.map((spec) => {
            const row = rows.find((r) => r.p.difficulty === spec.difficulty)
            if (row) return (
              <li key={spec.difficulty}>
                <PuzzleCard puzzle={row.p} marks={row.marks} status={row.status} showLevel onOpen={onOpen} />
              </li>
            )
            const making = daily.making.includes(spec.difficulty)
            return (
              <li key={spec.difficulty}>
                <PendingCard size={spec.size} label={DIFFICULTY_LABEL[spec.difficulty]} note={making ? 'Making…' : 'Not available'} />
              </li>
            )
          })}
          <li>
            <CalendarEntry onOpen={() => setCalendar({ day: null })} />
          </li>
        </ul>
      )}
      {/* In the body: the folding group would otherwise hold the fixed sheet. */}
      {calendar && createPortal(<CalendarSheet daily={daily} initialDay={calendar.day} onOpen={onOpen} onClose={() => setCalendar(null)} />, document.body)}
    </section>
  )
}
