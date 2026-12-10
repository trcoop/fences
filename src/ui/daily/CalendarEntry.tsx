import { LAUNCH_DATE } from '../../engine/calendar'
import { CalendarIcon, ChevronIcon } from '../components/icons'
import { shortDate } from './dayLabel'

/** Opens the daily calendar, to play any earlier day. */
export function CalendarEntry({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="card cal-entry" onClick={onOpen}>
      <span className="cal-entry-icon">
        <CalendarIcon />
      </span>
      <span className="card-text">
        <strong>Calendar</strong>
        <small>Play any day since {shortDate(LAUNCH_DATE)}</small>
      </span>
      <ChevronIcon />
    </button>
  )
}
