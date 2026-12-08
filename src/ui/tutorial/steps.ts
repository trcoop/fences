import { cellEdges, edgeCount, edgeIndex } from '../../engine/board'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { PUZZLES } from '../../engine/puzzles'
import { isSolved } from '../../engine/rules'
import { GOAL_TEXT } from '../hint/goal'

export interface StepBoard {
  puzzle: Puzzle
  start: Mark[]
  /** True once the player has done what the step asks. */
  done: (marks: Mark[], seen: Seen) => boolean
}

/** What the player has done so far on a step's board. */
export interface Seen {
  line: boolean
  cross: boolean
  cleared: boolean
  navigated: boolean
}

export interface Step {
  title: string
  text: string
  /** Shown once the step is done. */
  praise?: string
  board?: StepBoard
}

const blank = (w: number, h: number) => new Array<Mark>(edgeCount(w, h)).fill(0)
const puzzle = (w: number, h: number, clues: (number | null)[]): Puzzle => ({ id: 'tutorial', width: w, height: h, clues })

// Step 1: a 2x2 loop with one gap (the top-left edge).
const goal = puzzle(2, 2, [2, 2, 2, 2])
const goalStart = blank(2, 2)
for (const e of [1, edgeIndex(2, 2, 'h', 0, 2), edgeIndex(2, 2, 'h', 1, 2), edgeIndex(2, 2, 'v', 0, 0), edgeIndex(2, 2, 'v', 0, 1), edgeIndex(2, 2, 'v', 2, 0), edgeIndex(2, 2, 'v', 2, 1)])
  goalStart[e] = 1

const zero = puzzle(3, 3, [null, null, null, null, 0, null, null, null, null])
const corner = puzzle(3, 3, [3, null, null, null, null, null, null, null, null])
// Any real puzzle will do for moving around; the player may try it too.
const pan = PUZZLES.find((p) => p.width === 7) ?? PUZZLES[0]

export const STEPS: Step[] = [
  {
    title: 'Draw one loop',
    text: `${GOAL_TEXT} Each number says how many of its four sides the loop uses. Tap the gap to close this loop.`,
    praise: 'Solved. That’s the whole game.',
    board: { puzzle: goal, start: goalStart, done: (m) => isSolved(goal, m) },
  },
  {
    title: 'Line, cross, clear',
    text: 'Tap an edge once for a line, again for an ×, and a third time to clear it. Use × for sides you know the loop can’t use.',
    praise: 'Got it. No long-press needed.',
    board: { puzzle: puzzle(2, 1, [null, null]), start: blank(2, 1), done: (_, s) => s.line && s.cross && s.cleared },
  },
  {
    title: 'Zoom and move',
    text: 'Pinch to zoom and drag to move; on a computer, scroll or use the trackpad. A drag never draws anything, so move freely.',
    praise: 'Nice. Fit (in the toolbar) brings the whole board back.',
    board: { puzzle: pan, start: blank(pan.width, pan.height), done: (_, s) => s.navigated },
  },
  {
    title: 'A 0 has no lines',
    text: 'None of a 0’s sides can be part of the loop. Cross all four.',
    praise: 'Right. Crosses are just as useful as lines.',
    board: { puzzle: zero, start: blank(3, 3), done: (m) => cellEdges(3, 3, 1, 1).every((e) => m[e] === 2) },
  },
  {
    title: 'A 3 in a corner',
    text: 'A 3 in a corner must use both outside sides: if it skipped one, the loop would hit the corner dot and stop dead. Draw both.',
    praise: 'Exactly. Rules like this get you started on every puzzle.',
    board: {
      puzzle: corner,
      start: blank(3, 3),
      done: (m) => m[edgeIndex(3, 3, 'h', 0, 0)] === 1 && m[edgeIndex(3, 3, 'v', 0, 0)] === 1,
    },
  },
  {
    title: 'Tools when you need them',
    text: 'Checkpoint saves your place; marks after it are drawn in a new colour, and you can Return to it in one tap or Keep the attempt. Check looks for mistakes. Settings has more aids, and this guide.',
  },
]
