/**
 * "Why?" demos, one per rule, as plain data: try the wrong choice, follow what it
 * forces, and show where it breaks. why.test.ts checks every claim.
 */
import { edgeInfo } from '../board'
import { ex, RULE_EXAMPLES, SHORT_FIFTY, type RuleExample } from '../hints/examples'
import { hintFor } from '../hints/hint'
import { ruleById } from './index'

/** Marks are written as in parseMarks; [x, y] names a cell or a dot. */
export type WhyStep = { text: string } & (
  /** `one`: two edges ('h 1,1 v 1,1') of which exactly one must be a line. `trail`: dots passed so far. */
  /** `ends`: dots to count, numbered 1, 2, 3… `walls`: decided edges to point at ('h 1,1 v 1,1'). */
  | { kind: 'look'; cells?: [number, number][]; one?: string; trail?: [number, number][]; section?: [number, number][]; dots?: [number, number][]; ends?: [number, number][]; walls?: string }
  /** The wrong choice. Starts again from the case's board. */
  /** `trying`: one of the cases to check under that wrong choice. */
  | { kind: 'suppose'; marks: string; trying?: string }
  /** What a rule then forces. */
  | { kind: 'force'; rule: string; marks: string }
  /** `odd`: lines crossed walking straight across the board, an impossible odd number.
   *  `ends`: every loose end inside `section`, now closed off, an impossible odd number. */
  | { kind: 'break'; cells?: [number, number][]; dots?: [number, number][]; loop?: boolean; odd?: string; section?: [number, number][]; ends?: [number, number][] }
  /** One of the arrangements that stay possible. */
  | { kind: 'arrange'; marks: string }
  /** What every arrangement has in common. */
  | { kind: 'shared'; marks: string }
  /** The right move. */
  | { kind: 'so'; marks: string }
)

export interface WhyCase {
  board: RuleExample
  steps: WhyStep[]
}

const E = RULE_EXAMPLES

/** Two 3s, plus a 1 far enough off that a loop round the 3s alone leaves it out. */
const twoThrees = ex(['....', '.33.', '1...'], '', [1, 1])

const DEMOS: Record<string, WhyCase[]> = {
  'cell-done': [{ board: E['cell-done'], steps: [
    { kind: 'suppose', marks: 'h 1,2=l', text: 'This 2 has its two lines. Suppose we draw one more.' },
    { kind: 'break', cells: [[1, 1]], text: 'Now the 2 has three lines. Too many.' },
    { kind: 'so', marks: 'h 1,2=x v 2,1=x', text: 'So its other sides are crosses.' },
  ] }],
  'cell-fill': [{ board: E['cell-fill'], steps: [
    { kind: 'suppose', marks: 'h 1,1=x', text: 'One side of this 3 is crossed. Suppose we cross another.' },
    { kind: 'break', cells: [[1, 1]], text: 'Only two sides are left, so the 3 can’t be met.' },
    { kind: 'so', marks: 'h 1,1=l h 1,2=l v 2,1=l', text: 'So every open side is a line.' },
  ] }],
  'dot-full': [{ board: E['dot-full'], steps: [
    { kind: 'suppose', marks: 'h 1,1=l', text: 'The loop already goes in and out of the middle dot. Suppose a third line.' },
    { kind: 'break', dots: [[1, 1]], text: 'Three lines meet at one dot. The loop would branch.' },
    { kind: 'so', marks: 'h 1,1=x v 1,1=x', text: 'So the other edges are crosses.' },
  ] }],
  'dot-dead-end': [{ board: E['dot-dead-end'], steps: [
    { kind: 'suppose', marks: 'v 1,1=l', text: 'Three edges at the middle dot are crossed. Suppose the last one is a line.' },
    { kind: 'break', dots: [[1, 1]], text: 'The line reaches the dot and has no way out: a dead end.' },
    { kind: 'so', marks: 'v 1,1=x', text: 'So that edge is a cross.' },
  ] }],
  'dot-continue': [{ board: E['dot-continue'], steps: [
    { kind: 'suppose', marks: 'v 1,1=x', text: 'A line reaches the middle dot. Suppose the last way on is crossed.' },
    { kind: 'break', dots: [[1, 1]], text: 'The line just stops. A loop has no loose ends.' },
    { kind: 'so', marks: 'v 1,1=l', text: 'So the line goes that way.' },
  ] }],
  'closed-corner': [
    { board: E['closed-corner'], steps: [
      { kind: 'suppose', marks: 'h 0,0=x', text: 'A 3 in the corner. Suppose its top side is not a line.' },
      { kind: 'force', rule: 'dot-dead-end', marks: 'v 0,0=x', text: 'Then a line up the left side would dead-end at the corner, so it is crossed too.' },
      { kind: 'break', cells: [[0, 0]], text: 'Only two sides are left for the 3.' },
      { kind: 'so', marks: 'h 0,0=l v 0,0=l', text: 'So both corner sides are lines. The left side works the same way as the top.' },
    ] },
    { board: ex(['1..', '...', '...'], '', [0, 0]), steps: [
      { kind: 'suppose', marks: 'h 0,0=l', text: 'Now a 1 in the corner. Suppose its top side is a line.' },
      { kind: 'force', rule: 'dot-continue', marks: 'v 0,0=l', text: 'At the corner the line can only turn down the left side.' },
      { kind: 'break', cells: [[0, 0]], text: 'That gives the 1 two lines.' },
      { kind: 'so', marks: 'h 0,0=x v 0,0=x', text: 'So for a 1, both corner sides are crosses.' },
    ] },
  ],
  'line-into-3': [
    { board: E['line-into-3'], steps: [
      { kind: 'suppose', marks: 'h 1,2=x', text: 'A line touches this 3’s corner. Suppose the far bottom side is not a line.' },
      { kind: 'force', rule: 'cell-fill', marks: 'h 1,1=l v 1,1=l v 2,1=l', text: 'The 3 then needs all of its other sides.' },
      { kind: 'break', dots: [[1, 1]], text: 'Three lines meet at the corner dot.' },
      { kind: 'so', marks: 'h 1,2=l v 2,1=l', text: 'So the bottom is a line, and by the same test the right side is too.' },
    ] },
    { board: E['line-into-3'], steps: [
      { kind: 'suppose', marks: 'v 1,0=l', text: 'Now suppose the line turns up, away from the 3.' },
      { kind: 'force', rule: 'dot-full', marks: 'h 1,1=x v 1,1=x', text: 'The corner dot is full, so both of the 3’s sides there are crossed.' },
      { kind: 'break', cells: [[1, 1]], text: 'Only two sides are left for the 3.' },
      { kind: 'so', marks: 'v 1,0=x', text: 'So the way up is a cross.' },
    ] },
  ],
  'line-into-1': [{ board: E['line-into-1'], steps: [
    { kind: 'suppose', marks: 'h 1,2=l', text: 'A line must turn along this 1. Suppose the 1 uses its far bottom side instead.' },
    { kind: 'force', rule: 'cell-done', marks: 'h 1,1=x v 1,1=x v 2,1=x', text: 'That is the 1’s only line, so its other sides are crossed.' },
    { kind: 'break', dots: [[1, 1]], text: 'The incoming line is now stuck: a dead end.' },
    { kind: 'so', marks: 'h 1,2=x v 2,1=x', text: 'So both far sides are crosses.' },
  ] }],
  'adjacent-3s': [{ board: twoThrees, steps: [
    { kind: 'suppose', marks: 'v 2,1=x', text: 'Suppose the side the two 3s share is not a line.' },
    { kind: 'force', rule: 'cell-fill', marks: 'h 1,1=l h 1,2=l v 1,1=l', text: 'The left 3 needs its other three sides.' },
    { kind: 'force', rule: 'cell-fill', marks: 'h 2,1=l h 2,2=l v 3,1=l', text: 'So does the right 3.' },
    { kind: 'break', loop: true, text: 'That closes a small loop. The 1 is left out.' },
    { kind: 'arrange', marks: 'v 1,1=l v 2,1=l v 3,1=l h 1,1=l h 2,2=l', text: 'With the middle line, one way is this snake.' },
    { kind: 'arrange', marks: 'v 1,1=l v 2,1=l v 3,1=l h 1,2=l h 2,1=l', text: 'The only other way is the mirror snake.' },
    { kind: 'shared', marks: 'v 1,1=l v 2,1=l v 3,1=l v 2,0=x v 2,2=x', text: 'Both have these three lines. The middle line turns, so it never carries straight on.' },
  ] }],
  'diagonal-3s': [{ board: E['diagonal-3s'], steps: [
    { kind: 'suppose', marks: 'h 1,1=x', text: 'Suppose an outer side of one 3 is not a line.' },
    { kind: 'force', rule: 'cell-fill', marks: 'h 1,2=l v 1,1=l v 2,1=l', text: 'That 3 needs its other three sides.' },
    { kind: 'force', rule: 'dot-full', marks: 'h 2,2=x v 2,2=x', text: 'The shared corner now has two lines, so the other 3 loses two sides.' },
    { kind: 'break', cells: [[2, 2]], text: 'The other 3 has only two sides left.' },
    { kind: 'so', marks: 'h 1,1=l v 1,1=l h 2,3=l v 3,2=l', text: 'So that side is a line. The same test works for all four outer sides.' },
  ] }],
  'no-early-loop': [{ board: E['no-early-loop'], steps: [
    { kind: 'suppose', marks: 'h 1,2=l', text: 'Suppose we join the two ends of this line.' },
    { kind: 'break', loop: true, cells: [[2, 2]], text: 'The loop is closed, but the 1 has no line and never can.' },
    { kind: 'so', marks: 'h 1,2=x', text: 'So that edge is a cross.' },
  ] }],
  'line-into-2': [{ board: E['line-into-2'], steps: [
    { kind: 'suppose', marks: 'h 2,2=x', trying: 'v 2,1=x h 1,2=x', text: 'Suppose the loop does not leave the far corner. It uses both of the 2’s sides there, or neither. First, neither.' },
    { kind: 'force', rule: 'cell-fill', marks: 'h 1,1=l v 1,1=l', text: 'The 2 then needs both of its other sides.' },
    { kind: 'break', dots: [[1, 1]], text: 'With the incoming line, three lines meet at this dot.' },
    { kind: 'suppose', marks: 'h 2,2=x', trying: 'v 2,1=l h 1,2=l', text: 'Now try both.' },
    { kind: 'force', rule: 'cell-done', marks: 'h 1,1=x v 1,1=x', text: 'The 2 is full, so its other sides are crossed.' },
    { kind: 'break', dots: [[1, 1]], text: 'The incoming line has nowhere to go: a dead end.' },
    { kind: 'so', marks: 'h 2,2=l', text: 'Both fail, so the loop does leave the far corner. Down is crossed, so it goes right.' },
  ] }],
  'inside-outside': [{ board: E['inside-outside'], steps: [
    { kind: 'look', cells: [[1, 0], [1, 1]], text: 'Each line has inside on one side and outside on the other. Beyond the board is outside, so both middle squares are inside.' },
    { kind: 'suppose', marks: 'h 1,1=l', text: 'Suppose there is a line between them.' },
    { kind: 'break', odd: 'h 1,0 h 1,1 h 1,2', text: 'Walk from above the board to below it. You cross 3 lines. A loop you go into, you must come out of, so the count is always even.' },
    { kind: 'so', marks: 'h 1,1=x', text: 'So there is no line between two inside squares.' },
  ] }],
}

/** The guide's board: the top-left 3x3 dots, with loose ends 1, 2, 3 in reading order. */
const WALLED: [number, number][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]
const ENDS: [number, number][] = [[1, 0], [0, 1], [2, 2]]

/** Ends join two at a time, so a closed section can't hold an odd number of them. */
DEMOS['even-ends'] = [{ board: E['even-ends'], steps: [
  { kind: 'look', section: WALLED, ends: ENDS, text: 'Crosses and the board edge wall off these dots. Count the loose line ends inside: 1, 2, 3.' },
  { kind: 'look', section: WALLED, ends: ENDS, walls: 'h 2,0 h 2,1 h 2,2 v 1,2 v 2,2', text: 'Every way out is decided but the bottom-left one. Four are crossed. One has a line: the line that brought in end 3, already counted.' },
  { kind: 'look', section: WALLED, ends: ENDS, text: 'The loop has no loose ends, so each end here must join another end inside, or leave by the open way out.' },
  { kind: 'suppose', marks: 'v 0,2=x', text: 'Suppose the last way out is crossed too. Now nothing more can leave.' },
  { kind: 'break', section: WALLED, ends: ENDS, text: 'Ends join in pairs. Join any two, and the third has no partner left: 3 is odd.' },
  { kind: 'so', marks: 'v 0,2=l', text: 'So a line goes out. Odd count: a line. Even count: an x.' },
] }]

DEMOS.chaining = [{ board: E.chaining, steps: [
  { kind: 'look', trail: [[1, 1]], one: 'h 0,1 v 1,0', text: 'At this corner one edge is a line and one is crossed: exactly one line.' },
  { kind: 'look', trail: [[1, 1]], one: 'h 1,1 v 1,1', text: 'The loop uses two edges at a dot, or none. One is used here, so exactly one of the opposite two is a line.' },
  { kind: 'look', trail: [[1, 1], [2, 2]], cells: [[1, 1]], one: 'h 1,2 v 2,1', text: 'The 2 needs two lines. One is at this corner, so exactly one is at its far corner.' },
  { kind: 'look', trail: [[1, 1], [2, 2]], one: 'h 2,2 v 2,2', text: 'Through the dot again: exactly one of these two.' },
  { kind: 'look', trail: [[1, 1], [2, 2], [3, 3]], cells: [[2, 2]], one: 'h 2,3 v 3,2', text: 'The next 2 passes it to its far corner in the same way.' },
  { kind: 'look', trail: [[1, 1], [2, 2], [3, 3]], one: 'h 3,3 v 3,3', text: 'And through the last dot. Exactly one of these two is a line, and one is already crossed.' },
  { kind: 'so', marks: 'h 3,3=l', text: 'So the other one is a line.' },
] }]

/** The 50/50 demo is the real chain the hint engine finds on a small board. */
function fiftyCase(): WhyCase {
  const { puzzle, marks } = SHORT_FIFTY
  const h = hintFor(puzzle, marks, null)
  if (h?.kind !== 'fifty') throw new Error('SHORT_FIFTY no longer needs a 50/50')
  const w = puzzle.width
  const write = (ps: { edge: number; mark: number }[]) =>
    ps.map((p) => {
      const { dir, x, y } = edgeInfo(w, puzzle.height, p.edge)
      return `${dir} ${x},${y}=${p.mark === 1 ? 'l' : 'x'}`
    }).join(' ')
  const board = { ...SHORT_FIFTY, marks: marks.slice() }
  for (const p of h.prep) board.marks[p.edge] = p.mark
  const at = (i: number, per: number): [number, number] => [i % per, Math.floor(i / per)]
  return {
    board,
    steps: [
      { kind: 'suppose', marks: write([h.assume]), text: 'No rule helps here, so try one way. Suppose this.' },
      ...h.steps.filter((s) => s.moves.length).map((s): WhyStep => ({ kind: 'force', rule: s.ruleId, marks: write(s.moves), text: `Then “${ruleById(s.ruleId)!.name}” forces this.` })),
      {
        kind: 'break',
        cells: h.broken.cells.map((c) => at(c, w)),
        dots: h.broken.dots.map((d) => at(d, w + 1)),
        loop: h.broken.edges.length > 0,
        text: h.broken.reason,
      },
      { kind: 'so', marks: write(h.moves), text: 'The guess failed, so the other choice is right.' },
    ],
  }
}

export const whyDemo = (ruleId: string): WhyCase[] | undefined => (ruleId === 'fifty-fifty' ? [fiftyCase()] : DEMOS[ruleId])
