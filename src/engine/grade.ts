import { allowance, DIFFICULTIES, type Difficulty } from './difficulty'
import type { Puzzle } from './puzzle'
import { solveWith, type SolveResult } from './solver'

export interface Grade {
  difficulty: Difficulty
  rulesUsed: string[]
  lookaheads: number[]
}

/** The difficulty a solve needed: the hardest rule level, and how many and how long its 50/50s were. */
export function difficultyOf(r: SolveResult, cells: number): Difficulty {
  const hard = allowance('hard', cells)
  const look = r.lookaheads
  if (look.length > hard.lookCount || look.some((n) => n > hard.lookLength)) return 'expert'
  if (look.length > 0) return 'hard'
  return DIFFICULTIES[Math.max(0, r.maxLevel)]
}

/** Grades a puzzle, or null if it can't be solved by the allowed logic (or has no unique solution). */
export function grade(p: Puzzle): Grade | null {
  const cells = p.width * p.height
  const r = solveWith(p, allowance('expert', cells))
  if (!r.solved) return null
  return { difficulty: difficultyOf(r, cells), rulesUsed: r.rulesUsed, lookaheads: r.lookaheads }
}
