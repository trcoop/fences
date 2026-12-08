import { SHORT_FIFTY } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { FiftyHint } from '../../engine/hints/types'
import { moveBoard, ruleBoard, ruleName } from './moveBoard'
import type { Step } from './types'

/** A board where no rule helps: show the guess that breaks, and ask for the other mark. */
function fiftyBoard() {
  const base = SHORT_FIFTY
  const h = hintFor(base.puzzle, base.marks, null) as FiftyHint
  const start = base.marks.slice()
  for (const p of h.prep) start[p.edge] = p.mark
  const assumed = [h.assume, ...h.steps.flatMap((s) => s.moves)]
  return moveBoard({ ...base, marks: start }, h.moves, { show: { assumed, bad: h.broken } })
}

export const HARD: Step[] = [
  {
    title: ruleName('no-early-loop'),
    text: 'Joining these two ends would make a little loop and leave the 1 out. Put an x there.',
    praise: 'Right. Only one loop!',
    board: ruleBoard('no-early-loop', 'h 1,2=x'),
  },
  {
    title: ruleName('line-into-2'),
    text: 'You need two things: a line into a 2, AND an x on the way past it. A line alone is not enough, it could turn away. With both, the 2 uses one side at the far corner, and the loop leaves that corner one way. Draw both.',
    praise: 'Tricky one. Well done!',
    board: ruleBoard('line-into-2', 'v 2,1=l h 2,2=l'),
  },
  {
    title: ruleName('inside-outside'),
    text: 'Both middle squares have a line between them and the outside, so both are inside the loop. No line goes between two insides: x the side they share.',
    praise: 'Yes! Inside next to inside means x.',
    board: { ...ruleBoard('inside-outside', 'h 1,1=x'), show: { cells: [1, 4] } },
  },
  {
    title: '50/50',
    text: 'No rule helps? Guess and see. The dashed marks guess an x, and something breaks. So the guess was wrong: draw a line there.',
    praise: 'That’s a 50/50. A wrong guess tells you the right answer.',
    board: fiftyBoard(),
    why: 'fifty-fifty',
  },
]
