import { canShowMonth, isPlayableDay, monthGrid, shiftMonth, type Month } from '../../engine/calendar'
import type { DayMark } from '../../dailyDays'
import { BackIcon, ChevronIcon } from '../components/icons'
import { longDayLabel, monthLabel, weekdayLetters } from './dayLabel'

interface Props {
  month: Month
  today: string
  weekStart: number
  markOf: (date: string) => DayMark
  onMonth: (m: Month) => void
  onDay: (date: string) => void
}

const MARK_TEXT = { all: ', all solved', some: ', some solved', none: '' }

/** A month of days: earlier days to pick, solved days marked, today ringed. */
export function MonthGrid({ month, today, weekStart, markOf, onMonth, onDay }: Props) {
  const prev = shiftMonth(month, -1)
  const next = shiftMonth(month, 1)
  return (
    <div className="cal">
      <div className="cal-head">
        <button className="cal-nav" aria-label="Previous month" disabled={!canShowMonth(prev, today)} onClick={() => onMonth(prev)}>
          <BackIcon />
        </button>
        <strong aria-live="polite">{monthLabel(month)}</strong>
        <button className="cal-nav is-next" aria-label="Next month" disabled={!canShowMonth(next, today)} onClick={() => onMonth(next)}>
          <ChevronIcon />
        </button>
      </div>
      <div className="cal-grid" role="grid">
        <div className="cal-row" role="row">
          {weekdayLetters(weekStart).map((l, i) => (
            <span key={i} className="cal-weekday" role="columnheader">
              {l}
            </span>
          ))}
        </div>
        {monthGrid(month, weekStart).map((week, w) => (
          <div className="cal-row" role="row" key={w}>
            {week.map((date, i) => {
              if (!date) return <span key={i} className="cal-day is-blank" role="gridcell" />
              const mark = markOf(date)
              const playable = isPlayableDay(date, today)
              const cls = ['cal-day', `is-${mark}`, date === today && 'is-today'].filter(Boolean).join(' ')
              return (
                <span key={i} role="gridcell">
                  <button className={cls} disabled={!playable} onClick={() => onDay(date)} aria-label={`${longDayLabel(date)}${date === today ? ', today' : ''}${MARK_TEXT[mark]}`} aria-current={date === today ? 'date' : undefined}>
                    <span className="cal-num">{Number(date.slice(8))}</span>
                    <span className="cal-mark" />
                  </button>
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
