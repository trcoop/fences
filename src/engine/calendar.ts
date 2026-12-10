/**
 * Calendar math for daily puzzles, on YYYY-MM-DD dates in the device's local
 * calendar. Plain functions, no DOM.
 */

/** The first day with daily puzzles: the calendar starts here. */
export const LAUNCH_DATE = '2026-12-01'

export interface Month {
  year: number
  /** 1-12. */
  month: number
}

const two = (n: number) => String(n).padStart(2, '0')

/** The device-local calendar date, YYYY-MM-DD. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

const parts = (date: string) => date.split('-').map(Number)

/** The date `n` days from `date`. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = parts(date)
  return dateKey(new Date(y, m - 1, d + n))
}

export function monthOf(date: string): Month {
  const [year, month] = parts(date)
  return { year, month }
}

export function shiftMonth({ year, month }: Month, n: number): Month {
  const i = year * 12 + month - 1 + n
  return { year: Math.floor(i / 12), month: (i % 12) + 1 }
}

const monthIndex = ({ year, month }: Month) => year * 12 + month

/**
 * The month in weeks of seven days (null outside the month). `weekStart` is
 * 0 for Sunday, 1 for Monday (default).
 */
export function monthGrid({ year, month }: Month, weekStart = 1): (string | null)[][] {
  const days = new Date(year, month, 0).getDate()
  const lead = (new Date(year, month - 1, 1).getDay() - weekStart + 7) % 7
  const cells: (string | null)[] = new Array(lead).fill(null)
  for (let d = 1; d <= days; d++) cells.push(`${year}-${two(month)}-${two(d)}`)
  while (cells.length % 7) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/** A day can be played from launch up to today, never ahead. */
export const isPlayableDay = (date: string, today: string) => date >= LAUNCH_DATE && date <= today

/** Months shown: from the launch month to this one. */
export const canShowMonth = (m: Month, today: string) => monthIndex(m) >= monthIndex(monthOf(LAUNCH_DATE)) && monthIndex(m) <= monthIndex(monthOf(today))
