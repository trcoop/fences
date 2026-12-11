import { ex, moveBoard, ruleBoard, ruleName } from './moveBoard'
import { parseMarks } from '../../engine/hints/examples'
import { SHADE_INSIDE, SHADE_OUTSIDE, setShades, noShades } from '../../engine/shading'
import type { Step } from './types'

// The even-ends board (4x4 cells, 5 dots a row): the top-left 3x3 dots are walled off.
const counting = ruleBoard('even-ends', 'v 0,2=l')
const SECTION = [0, 1, 2, 5, 6, 7, 10, 11, 12]
/** The loose ends, numbered 1, 2, 3 in reading order. */
const ENDS = [1, 5, 12]
/** The decided ways out: four crosses and the line on the right. */
const WALLS = parseMarks(4, 4, 'h 2,0=x h 2,1=x h 2,2=l v 1,2=x v 2,2=x').map((p) => p.edge)

/*
 * The shading board (3x3): the line on top makes the top-left square inside, x's carry
 * that to the square on its right and the one below that, and the x on the bottom edge
 * makes the bottom-middle square outside. Green above purple: a line between them, which
 * only inside/outside can tell (no dot or clue touches it).
 */
const SHADING = ex(['...', '...', '...'], 'h 0,0=l v 1,0=x h 1,1=x h 1,3=x', null)
/** In the order the text asks for them. */
const SHADE_WANT = [
  { cell: 0, shade: SHADE_INSIDE },
  { cell: 1, shade: SHADE_INSIDE },
  { cell: 4, shade: SHADE_INSIDE },
  { cell: 7, shade: SHADE_OUTSIDE },
] as const
const SHADED = SHADE_WANT.reduce((s, w) => setShades(s, [w.cell], w.shade), noShades(9))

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
    text: 'Each end must join another end inside, or leave by the open way out. Ends join in pairs, and 3 is odd, so one end is left over. Draw a line out through the open way: it is the 4th end, so now the count is even and they can all pair up. With an even count you would x it instead.',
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
    title: 'Why shade?',
    text: 'That step worked because you knew both squares were inside. In a real puzzle you find that out hop by hop: a line between two squares means one is inside and one is outside, an x means both are on the same side. Shading keeps track for you: green for inside, purple for outside. Then you can see the edges: green next to purple needs a line, the same colour on both sides gets an x.',
  },
  {
    title: 'Shade as you go',
    text: 'Tap the glowing shade button to start shading. The line on top makes the top-left square inside: tap it once for green. An x keeps the side, so follow the x’s: shade the square to its right green, then the one below that. The x on the bottom edge makes the bottom-middle square outside: tap it twice for purple.',
    praise: 'Now you can see who is inside!',
    board: moveBoard(SHADING, [], { shade: { want: [...SHADE_WANT] } }),
  },
  {
    title: 'What shading shows',
    text: 'Look at the middle column: green sits right on top of purple. Inside next to outside always has a line between them. Tap the glowing shade button to go back to lines, then draw it.',
    praise: 'Yes! The shading showed you the line.',
    board: moveBoard(SHADING, parseMarks(3, 3, 'h 1,2=l'), { shade: { start: SHADED, on: true }, show: { frame: { x0: 1, y0: 1, x1: 2, y1: 3 } }, rule: { id: 'inside-outside', at: -1 } }),
  },
  {
    title: 'Back to lines',
    text: 'Shading is only for you: checks and hints never read it. In a puzzle the same half-filled square sits beside Fit (or press S). Tap it to shade, and tap it again to go back to lines. While shading, Undo and Redo work on the shading, and you can hold a square then drag to paint more.',
  },
]
