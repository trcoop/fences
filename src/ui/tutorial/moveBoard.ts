import { ex, parseMarks, RULE_EXAMPLES, type RuleExample } from '../../engine/hints/examples'
import type { Placement } from '../../engine/hints/types'
import type { Mark } from '../../engine/puzzle'
import { ruleById, RULES } from '../../engine/rules/index'
import type { StepBoard } from './types'

/** Done when exactly the asked-for marks have been added to the starting board. */
export function movesDone(start: Mark[], expect: Placement[]) {
  const goal = start.slice()
  for (const p of expect) goal[p.edge] = p.mark
  return (marks: Mark[]) => marks.every((m, e) => m === goal[e])
}

export function moveBoard(base: RuleExample, expect: Placement[], rest: Partial<StepBoard> = {}): StepBoard {
  return { puzzle: base.puzzle, start: base.marks, expect, done: movesDone(base.marks, expect), ...rest }
}

/** A board where the player makes the move one rule gives, starting from its guide example. */
export function ruleBoard(id: string, moves: string, example = RULE_EXAMPLES[id]): StepBoard {
  const { puzzle, at } = example
  const scope = RULES.find((r) => r.id === id)!.scope
  const clued = puzzle.clues.flatMap((c, i) => (c == null ? [] : [i]))
  const show = scope === 'dot' ? { dots: [at] } : { cells: clued }
  return moveBoard(example, parseMarks(puzzle.width, puzzle.height, moves), { rule: { id, at }, show })
}

export const ruleName = (id: string) => ruleById(id)!.name
export { ex }
