import { PUZZLES } from './engine/puzzles'

/** The first long pause on the first Beginner board opens the hint by itself. */
export const IDLE_TIP_MS = 40_000
/** After an ask, the next one waits for a longer pause, so asks are never closer than this. */
export const ASK_GAP_MS = 75_000
/** At most this many "Would you like a hint?" asks on one puzzle. */
export const MAX_ASKS = 4

/** The starter board: the first built-in Beginner puzzle, always, whoever is playing. */
export const firstBeginnerBoard = (id: string | undefined) => id !== undefined && id === PUZZLES.find((p) => p.difficulty === 'beginner')?.id

export interface IdleState {
  /** Automatic hints on ("Don't show me again" turns them off for good). */
  auto: boolean
  /** The pause hint has opened by itself once already (ever). */
  shown: boolean
  firstBoard: boolean
  /** Asks so far on this puzzle. */
  asks: number
}

/**
 * What a long pause brings: the hint itself the first time ever, then a "Would you
 * like a hint?" ask, up to MAX_ASKS per puzzle. Only on the first Beginner board, and
 * never with automatic hints off.
 */
export function idleAction(s: IdleState): 'show' | 'ask' | null {
  if (!s.auto || !s.firstBoard) return null
  if (!s.shown) return 'show'
  return s.asks < MAX_ASKS ? 'ask' : null
}

/** How long a pause counts as long: longer once an ask has been made, which caps how often it asks. */
export const idleDelay = (asks: number) => (asks === 0 ? IDLE_TIP_MS : ASK_GAP_MS)
