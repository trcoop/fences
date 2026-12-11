import type { RuleHint } from './types'

/** A rule hint the board allows, how hard its rule is, and whether its marks make a new line forced. */
export interface Candidate {
  hint: RuleHint
  level: number
  /** By a rule that only crosses off what is already decided (a finished number, a dead end). */
  trivial: boolean
  unlocks: boolean
}

/** The hint's first suggested move is an x. */
export const leadsWithCross = (h: RuleHint) => h.moves[0]?.mark === 2

/**
 * For hints that open by themselves: lean toward an x that unblocks the player.
 * Keeps `normal` unless it isn't x-first and another candidate is, with a rule no
 * harder; among those, one that makes a new line forced (a number completed, a
 * line with one way on) comes first. Plain crosses (a finished 0, a dead end) are
 * worth a hint of their own only when they force a line.
 */
export function preferCrossHint(normal: Candidate, others: Candidate[]): RuleHint {
  if (leadsWithCross(normal.hint)) return normal.hint
  const fit = others.filter((c) => c.level <= normal.level && leadsWithCross(c.hint) && (c.unlocks || !c.trivial))
  return (fit.find((c) => c.unlocks) ?? fit[0])?.hint ?? normal.hint
}
