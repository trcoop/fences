import { edgeCount, edgeIndex } from '../../engine/board'
import { parseMarks } from '../../engine/hints/examples'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { ex, moveBoard, ruleBoard } from './moveBoard'
import type { Step } from './types'

const blank = (w: number, h: number) => new Array<Mark>(edgeCount(w, h)).fill(0)
const puzzle = (w: number, h: number, clues: (number | null)[]): Puzzle => ({ id: 'tutorial', width: w, height: h, clues })

// A 2x2 loop with one gap (the top-left edge).
const goal = puzzle(2, 2, [2, 2, 2, 2])
const goalStart = blank(2, 2)
for (const e of [1, edgeIndex(2, 2, 'h', 0, 2), edgeIndex(2, 2, 'h', 1, 2), edgeIndex(2, 2, 'v', 0, 0), edgeIndex(2, 2, 'v', 0, 1), edgeIndex(2, 2, 'v', 2, 0), edgeIndex(2, 2, 'v', 2, 1)])
  goalStart[e] = 1

// A line comes down to the middle dot. Until the 0's sides are crossed, it has three ways on.
const xsMatter = ex(['..', '0.'], 'v 1,0=l v 0,1=x h 0,2=x', [1, 1], 'dot')

// A line comes in from the left; crossing the 0's sides leaves one way on.
const why = ex(['.0', '..'], 'h 0,1=l h 1,0=x v 2,0=x', [1, 1], 'dot')

export const BEGINNER: Step[] = [
  {
    title: 'Make one loop',
    text: 'Draw one loop. Just one! No loose ends, and lines never split or cross. A number says how many of its sides are lines. Tap the gap.',
    praise: 'You did it! That’s the whole game.',
    board: { puzzle: goal, start: goalStart, done: (m) => isSolved(goal, m), expect: [{ edge: 0, mark: 1 }] },
  },
  {
    title: 'Line, x, empty',
    text: 'Tap a side once for a line. Tap again for an x. Tap again to clear it. Try all three. An x means “no line here”, and you’ll use lots of them.',
    praise: 'Great!',
    board: { puzzle: puzzle(2, 1, [null, null]), start: blank(2, 1), done: (_, s) => s.line && s.cross && s.cleared },
  },
  {
    title: 'Why x’s matter',
    text: 'The line must go on from the ringed dot. But where? Three ways look open. A 0 has no lines, so put an x on its two sides at the dot (tap twice). Then look again.',
    praise: 'See? With the x’s, only one way was left. x = no line here: it’s how you solve.',
    board: moveBoard(xsMatter, parseMarks(2, 2, 'h 0,1=x v 1,1=x h 1,1=l'), { show: { dots: [xsMatter.at] } }),
  },
  {
    title: 'The number is full',
    text: 'This 2 already has 2 lines. Put an x on its other sides. Remember: x = no line here.',
    praise: 'Yes! No more lines for that 2. Marking x’s is how you solve.',
    board: ruleBoard('cell-done', 'h 1,2=x v 2,1=x'),
  },
  {
    title: 'The number needs them all',
    text: 'This 3 has one x, so only 3 sides are left. Draw them all.',
    praise: 'Yes! The 3 is happy.',
    board: ruleBoard('cell-fill', 'h 1,1=l h 1,2=l v 2,1=l'),
  },
  {
    title: 'A dot takes two lines',
    text: 'The loop goes in and out of a dot once. This dot has 2 lines. Put an x on the other two.',
    praise: 'Right! Lines never split.',
    board: ruleBoard('dot-full', 'h 1,1=x v 1,1=x'),
  },
  {
    title: 'Dead end',
    text: 'This dot has x’s on three sides. A line coming up into it would hit a dead end: no way on. So the last side gets an x too.',
    praise: 'Nice catch!',
    board: ruleBoard('dot-dead-end', 'v 1,1=x'),
  },
  {
    title: 'Keep going',
    text: 'A line can’t just stop. This one has only one way to go. Draw it.',
    praise: 'You know all the Beginner tricks!',
    board: ruleBoard('dot-continue', 'v 1,1=l'),
  },
  {
    title: 'Put it together',
    text: 'Here is why x’s help. The 0 wants no lines. Put an x on its two empty sides (tap twice). Now where can the line go? Draw it.',
    praise: 'See? The x’s showed you where the line had to go.',
    board: moveBoard(why, parseMarks(2, 2, 'v 1,0=x h 1,1=x v 1,1=l'), { show: { dots: [why.at] } }),
  },
  {
    title: 'Helpers',
    text: 'Stuck? Ask for a Hint. Check says whether your marks are right. Lock stops your lines and ×s from changing until you Unlock. Checkpoint saves your place so you can try something, then Revert or Keep it. Above Beginner, hints and wrong checks are limited. Big board? Pinch, or use + and − on a computer, to zoom. Settings has this lesson again.',
  },
]
