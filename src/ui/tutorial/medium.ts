import { ruleBoard, ruleName } from './moveBoard'
import type { Step } from './types'

export const MEDIUM: Step[] = [
  {
    title: ruleName('no-early-loop'),
    text: 'Joining these two ends would make a little loop and leave the 1 out. Put an x there.',
    praise: 'Right. Only one loop!',
    board: ruleBoard('no-early-loop', 'h 1,2=x'),
  },
  {
    title: ruleName('line-into-2'),
    text: 'You need two things: a line into a 2, AND an x on the way past it. A line alone is not enough, it could turn away. With both, the loop must leave the far corner by one of its outside edges. Down is x: draw the other.',
    praise: 'Tricky one. Well done!',
    board: ruleBoard('line-into-2', 'h 2,2=l'),
  },
  {
    title: ruleName('even-ends'),
    text: 'The outlined dots are walled off, with one way out. One loose line end is inside. A loop that goes in must come out: draw the way out.',
    praise: 'Yes! In means out again.',
    board: { ...ruleBoard('even-ends', 'v 1,1=l'), show: { section: [0, 1, 4, 5], dots: [5] } },
  },
  {
    title: ruleName('inside-outside'),
    text: 'Both middle squares have a line between them and the outside, so both are inside the loop. No line goes between two insides: x the side they share.',
    praise: 'Yes! Inside next to inside means x.',
    board: { ...ruleBoard('inside-outside', 'h 1,1=x'), show: { cells: [1, 4] } },
  },
]
