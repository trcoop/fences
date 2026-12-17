import { DAILY_SPECS, dailyId, type DailySpec } from '../../engine/daily'
import { DIFFICULTY_LABEL } from '../../engine/difficulty'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Status } from '../../progress'
import { BackIcon } from '../components/icons'
import { StatusChip } from '../list/StatusChip'
import { Thumb } from '../list/Thumb'
import { longDayLabel } from './dayLabel'

export interface DayLevel {
  spec: DailySpec
  puzzle?: Puzzle
  marks: Mark[]
  status: Status
}

interface Props {
  date: string
  today: string
  levels: DayLevel[]
  /** The puzzle being made, and one that could not be. */
  making: string | null
  failed: string | null
  /** Today's levels still in the daily queue. */
  queued: string[]
  onBack: () => void
  onPick: (spec: DailySpec, puzzle?: Puzzle) => void
}

/** One day's five puzzles, with how far each has got. */
export function DayLevels({ date, today, levels, making, failed, queued, onBack, onPick }: Props) {
  return (
    <div className="cal-day-view">
      <div className="cal-head">
        <button className="cal-nav" aria-label="Back to the month" onClick={onBack}>
          <BackIcon />
        </button>
        <strong>{date === today ? `Today, ${longDayLabel(date)}` : longDayLabel(date)}</strong>
        <span className="cal-nav-space" />
      </div>
      <ul className="cal-levels">
        {DAILY_SPECS.map((spec) => {
          const l = levels.find((x) => x.spec === spec)!
          const id = dailyId(date, spec.difficulty)
          const busy = making === id || (!l.puzzle && queued.includes(id))
          const label = DIFFICULTY_LABEL[spec.difficulty]
          return (
            <li key={spec.difficulty}>
              <button className={`card cal-level is-${l.status}`} disabled={busy || (making !== null && !l.puzzle)} onClick={() => onPick(spec, l.puzzle)} aria-label={`${label} ${spec.size} × ${spec.size}`}>
                <Thumb p={l.puzzle ?? { id, width: spec.size, height: spec.size, clues: [] }} marks={l.marks} />
                <span className="card-text">
                  <strong>{label}</strong>
                  <small>
                    {spec.size} × {spec.size}
                  </small>
                </span>
                {busy ? <span className="chip">Making…</span> : failed === id ? <span className="chip">Try again</span> : <StatusChip status={l.status} puzzle={l.puzzle} marks={l.marks} />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
