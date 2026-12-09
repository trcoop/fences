import { allowance } from './difficulty'
import type { Puzzle } from './puzzle'
import { countSolutionsWithin } from './solve'
import { solveWith } from './solver'

/** Search budget for boards the rules can't finish; past it the puzzle is let through. */
const MAX_NODES = 50_000

/**
 * Whether a puzzle has exactly one solution. If the rule solver finishes it,
 * it is unique; otherwise a bounded search decides, and 'unknown' means the
 * search ran out of budget.
 */
export function checkUnique(p: Puzzle): 'unique' | 'none' | 'many' | 'unknown' {
  if (solveWith(p, allowance('expert', p.width * p.height)).solved) return 'unique'
  const n = countSolutionsWithin(p, 2, MAX_NODES)
  return n === null ? 'unknown' : n === 0 ? 'none' : n === 1 ? 'unique' : 'many'
}
