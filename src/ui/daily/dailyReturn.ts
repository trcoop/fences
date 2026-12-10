import { dailyDateOf } from '../../engine/daily'

/**
 * The day of the daily last played, so leaving the game returns to it: the
 * calendar on that day for an earlier day, the Daily group for today. Kept for
 * the session (it survives an update's reload); the list reads it once.
 */
const KEY = 'fences:daily-return'

/** Called as a game opens: a daily remembers its day, any other puzzle forgets it. */
export function rememberDailyDay(puzzleId: string): void {
  try {
    const date = dailyDateOf(puzzleId)
    if (date) sessionStorage.setItem(KEY, date)
    else sessionStorage.removeItem(KEY)
  } catch {
    // No session storage: the list opens at its top.
  }
}

/** The remembered day, if any (left in place until `forgetDailyDay`). */
export function dailyReturnDay(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function forgetDailyDay(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing to forget.
  }
}
