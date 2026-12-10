import { PREFIX, read, write } from './storage'
import { streaks } from './stats'

/** The last local date the streak note was shown. */
export const SEEN_KEY = `${PREFIX}streak-seen`

const MILESTONES: [number, (n: number) => string][] = [
  [365, () => 'A whole year in a row!'],
  [100, () => '100 days in a row. Wow.'],
  [50, () => '50 days in a row!'],
  [30, () => 'A month in a row!'],
  [14, () => 'Two weeks in a row!'],
  [7, () => 'A full week in a row!'],
  [3, () => 'Three days running.'],
  [2, () => 'Two days in a row.'],
  [1, () => 'Your streak has begun.'],
]

/** A short line for a streak of n days (n >= 1). */
function streakLine(n: number): string {
  const m = MILESTONES.find(([at]) => at === n)
  return m ? m[1](n) : `${n} days in a row.`
}

/**
 * A short, friendly line for the start of the day. Opening the app is what
 * counts, so today is always in `days`: a welcome the first time, a fresh
 * start after a break, otherwise the length of the streak.
 */
export function streakMessage(days: string[], today: string): string {
  const { current } = streaks(days, today)
  if (days.length <= 1 && current <= 1) return 'Welcome! Your streak starts today.'
  if (current <= 1) return 'Fresh start today. Come back tomorrow to build a streak.'
  return `${streakLine(current)} See you tomorrow.`
}

let session: { date: string; text: string | null } | null = null

/**
 * The note for the list, or null. It shows on the first open of each local
 * day (the date is stored when it shows) and stays for the session until
 * dismissed. `fresh` forgets the session, as a reload would.
 */
export function takeStreakNote(today: string, days: string[], fresh = false): string | null {
  if (fresh) session = null
  if (session?.date === today) return session.text
  const seen = read(SEEN_KEY)
  const text = seen === null || seen < today ? streakMessage(days, today) : null
  if (text) write(SEEN_KEY, today)
  session = { date: today, text }
  return text
}

export function dismissStreakNote(): void {
  if (session) session = { ...session, text: null }
}
