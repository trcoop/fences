export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert'

export const DIFFICULTIES: Difficulty[] = ['beginner', 'easy', 'medium', 'hard', 'expert']

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
}

/** Fewest chains a generated Hard puzzle needs. */
export const minChains = (cells: number) => Math.max(2, Math.round(cells / 90))

/**
 * Beginner is kept gentle without taking away rules: most squares stay numbered,
 * and the empty board has several places to start.
 */
export const BEGINNER_EASE = {
  clueShare: 0.75,
  openings: 3,
  /** Loops to try: few small ones have enough places to start, and a rejected one costs little. */
  attempts: 2000,
}

export const levelOf = (d: Difficulty) => DIFFICULTIES.indexOf(d)

/**
 * Look-ahead ("50/50") limits. Length = rule steps from the assumption to the
 * contradiction. Counts scale with board area (a big board is many small ones).
 * Tune from the owner's play.
 */
export const LOOKAHEAD = {
  hardMaxLength: 4,
  hardPer100Cells: 2,
  expertMaxLength: 8,
  expertPer100Cells: 12,
}

/** What the solver may use at one difficulty. */
export interface Allowance {
  /** Highest rule level allowed (index into DIFFICULTIES). */
  level: number
  /** Longest look-ahead allowed; 0 means none. */
  lookLength: number
  /** Most look-aheads allowed. */
  lookCount: number
}

export function allowance(d: Difficulty, cells: number): Allowance {
  const per = (n: number) => Math.max(1, Math.round((cells * n) / 100))
  switch (d) {
    case 'beginner':
      return { level: 0, lookLength: 0, lookCount: 0 }
    case 'easy':
      return { level: 1, lookLength: 0, lookCount: 0 }
    case 'medium':
      return { level: 2, lookLength: 0, lookCount: 0 }
    case 'hard':
      return { level: 3, lookLength: LOOKAHEAD.hardMaxLength, lookCount: per(LOOKAHEAD.hardPer100Cells) }
    case 'expert':
      return { level: 4, lookLength: LOOKAHEAD.expertMaxLength, lookCount: per(LOOKAHEAD.expertPer100Cells) }
  }
}
