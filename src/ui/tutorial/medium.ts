import { ruleBoard, ruleName } from './moveBoard'
import { parseMarks } from '../../engine/hints/examples'
import type { Step } from './types'

// The even-ends board (4x4 cells, 5 dots a row): the top-left 3x3 dots are walled off.
const counting = ruleBoard('even-ends', 'v 0,2=l')
const SECTION = [0, 1, 2, 5, 6, 7, 10, 11, 12]
/** The loose ends, numbered 1, 2, 3 in reading order. */
const ENDS = [1, 5, 12]
/** The decided ways out: four crosses and the line on the right. */
const WALLS = parseMarks(4, 4, 'h 2,0=x h 2,1=x h 2,2=l v 1,2=x v 2,2=x').map((p) => p.edge)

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
    title: `${ruleName('even-ends')}: count`,
    text: 'Crosses and the board edge wall off the outlined dots. Count the loose line ends inside: 1, 2, 3. Two belong to the line in the corner, one to the line coming in on the right. That is 3, an odd number.',
    board: { ...counting, look: true, show: { section: SECTION, dots: ENDS, numbers: ENDS } },
  },
  {
    title: `${ruleName('even-ends')}: ways out`,
    text: 'Now the ways out. Four are crossed. One already has a line: it is the line that brought in end 3, so it is already counted. Only the bottom-left way out is still open. Ends must pair up, and 3 will not, so the way out has to supply the missing one.',
    board: { ...counting, look: true, show: { section: SECTION, numbers: ENDS, reasons: WALLS } },
  },
  {
    title: ruleName('even-ends'),
    text: 'Each end must join another end inside, or leave by the open way out. Ends join in pairs, and 3 is odd, so one end is left over. Draw a line out through the open way: it is the 4th end, so the ends pair up (two pairs inside, or one pair and one end leaving). With an even count you would x it instead.',
    praise: 'Yes! Odd count, so a line goes out.',
    board: { ...counting, show: { section: SECTION, numbers: ENDS } },
  },
  {
    title: ruleName('inside-outside'),
    text: 'Both middle squares have a line between them and the outside, so both are inside the loop. No line goes between two insides: x the side they share.',
    praise: 'Yes! Inside next to inside means x.',
    board: { ...ruleBoard('inside-outside', 'h 1,1=x'), show: { cells: [1, 4] } },
  },
  {
    title: 'Shade as you go',
    text: 'In a puzzle, tap the half-filled square beside Fit. Then a tap on a cell shades it green for inside, sand for outside, or clears it. Tap the square again to go back to lines.',
  },
]
