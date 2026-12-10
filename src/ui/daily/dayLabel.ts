import type { Month } from '../../engine/calendar'

const at = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "Wed 9 Dec" from YYYY-MM-DD, in the device's language. */
export const dayLabel = (date: string) => at(date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

/** "9 Dec". */
export const shortDate = (date: string) => at(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/** "Wednesday 9 December": for screen readers and the day's heading. */
export const longDayLabel = (date: string) => at(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

/** "December 2026". */
export const monthLabel = ({ year, month }: Month) => new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

/** One-letter weekday names from `weekStart` (0 Sunday, 1 Monday). */
export function weekdayLetters(weekStart: number): string[] {
  // 4 Jan 2026 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 4 + ((weekStart + i) % 7)).toLocaleDateString(undefined, { weekday: 'narrow' }))
}

/** The first day of the week where the device is (Monday if it can't tell). */
export function weekStart(): number {
  try {
    const loc = new Intl.Locale(navigator.language) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } }
    const first = loc.getWeekInfo?.().firstDay ?? loc.weekInfo?.firstDay
    return first === undefined ? 1 : first % 7
  } catch {
    return 1
  }
}
