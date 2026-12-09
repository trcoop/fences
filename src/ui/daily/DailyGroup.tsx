import { DAILY_SPECS } from '../../engine/daily'
import { DIFFICULTY_LABEL } from '../../engine/difficulty'
import { ChevronIcon } from '../components/icons'
import { PuzzleCard } from '../list/PuzzleCard'
import { useGroupOpen } from '../list/useGroupOpen'
import type { PuzzleRow } from '../list/usePuzzleRows'
import type { DailyState } from './dailyMaker'
import { PendingCard } from './PendingCard'

interface Props {
  daily: DailyState
  /** Today's puzzles with their progress. */
  rows: PuzzleRow[]
  onOpen: (id: string) => void
}

/** "Mon 9 Dec" from YYYY-MM-DD, in the device's language. */
function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Today's puzzles, one per level, the same for everyone. Folds like the other groups. */
export function DailyGroup({ daily, rows, onOpen }: Props) {
  const solved = rows.filter((r) => r.status === 'solved').length
  const [open, toggle] = useGroupOpen('daily', true)
  return (
    <section className={`group daily${open ? ' is-open' : ''}`}>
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
        </ul>
      )}
    </section>
  )
}
