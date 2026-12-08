import { solutionOf } from '../../engine/aids'
import type { Mark, Puzzle } from '../../engine/puzzle'

const cache = new Map<string, Mark[] | null>()

/** The puzzle's only solution, worked out once per puzzle (null if it can't be found). */
export function cachedSolution(p: Puzzle): Mark[] | null {
  if (!cache.has(p.id)) cache.set(p.id, solutionOf(p))
  return cache.get(p.id)!
}
