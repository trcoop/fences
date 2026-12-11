import { edgeCount, edgeIndex } from '../../engine/board'
import { parseMarks } from '../../engine/hints/examples'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { isSolved } from '../../engine/rules'
import { chainBoard, ex, moveBoard, ruleBoard } from './moveBoard'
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

// A chain on a real 4x4 puzzle (unique solution): each move is the only Beginner move
// there is, and it makes the next one possible, ending with a line that must go on.
const together = ex(['131.', '...1', '1.3.', '3222'], 'h 0,4=l h 1,4=l v 0,3=l v 0,1=x', null)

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
    text: 'Now use them together. Each move makes the next one possible. Follow the glow, one move at a time.',
    praise: 'That’s solving! Each move opened the next, until the line had only one way to go.',
    board: chainBoard(together, [
      { rule: 'dot-full', at: [1, 4], moves: 'v 1,3=x', say: 'This dot has 2 lines, so its last side gets an x.' },
      { rule: 'cell-fill', at: [0, 3], moves: 'h 0,3=l', say: 'The 3 has an x now, so every other side is a line.' },
      { rule: 'cell-done', at: [0, 2], moves: 'h 0,2=x v 0,2=x v 1,2=x', say: 'That line is the 1’s one line, so x its other sides.' },
      { rule: 'dot-continue', at: [1, 3], moves: 'h 1,3=l', say: 'A line can’t stop, and the x’s block two ways. Only one is left.' },
      { rule: 'cell-done', at: [1, 3], moves: 'v 2,3=x', say: 'This 2 now has its 2 lines, so x its last side.' },
      { rule: 'dot-continue', at: [2, 4], moves: 'h 2,4=l', say: 'The bottom line hits that x. It can’t stop, so it goes on.' },
    ]),
  },
  {
    title: 'Helpers',
    text: 'Stuck? Ask for a Hint. Check says whether your marks are right. Lock stops your lines and ×s from changing until you Unlock. Checkpoint saves your place so you can try something, then Revert or Keep it. Above Beginner, hints and wrong checks are limited. Big board? Pinch, or use + and − on a computer, to zoom. Settings has this lesson again.',
  },
]
