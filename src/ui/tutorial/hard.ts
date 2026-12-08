import { SHORT_FIFTY } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { FiftyHint } from '../../engine/hints/types'
import { moveBoard } from './moveBoard'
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
    title: '50/50',
    text: 'No rule helps? Guess and see. The dashed marks guess an x, and something breaks. So the guess was wrong: draw a line there.',
    praise: 'That’s a 50/50. A wrong guess tells you the right answer.',
    board: fiftyBoard(),
    why: 'fifty-fifty',
  },
]
