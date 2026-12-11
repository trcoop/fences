import type { Placement } from '../../engine/hints/types'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Shade } from '../../engine/shading'
import type { HintMarks } from '../board/HintLayer'

/** What the player has done so far on a step's board. */
export interface Seen {
  line: boolean
  cross: boolean
  cleared: boolean
}

/** One move of a chain: the marks one rule gives, where it looks, and a short line naming it. */
export interface ChainLink {
  moves: Placement[]
  say: string
  show: HintMarks
  rule: { id: string; at: number }
}

/** One cell to shade: inside (1) or outside (2). */
export interface ShadeWant {
  cell: number
  shade: Shade
}

/** A step that uses the real shading tool (see engine/shading). */
export interface StepShading {
  /** Shading already on the board. */
  start?: Shade[]
  /** Cells to shade, in the order the step's text asks for them. */
  want?: ShadeWant[]
  /** Starts with taps shading cells. */
  on?: boolean
}

export interface StepBoard {
  puzzle: Puzzle
  start: Mark[]
  /** True once the player has done what the step asks. */
  done: (marks: Mark[], seen: Seen) => boolean
  /** Highlights while the step is not yet done. */
  show?: HintMarks
  /** The marks the step asks for. */
  expect?: Placement[]
  /** The same marks as moves to make in order, each enabled by the ones before (expect is all of them). */
  chain?: ChainLink[]
  /** Only to look at: taps do nothing, and the step needs no move. */
  look?: boolean
  /** Shading: the toggle shows, and the step is done only once the shading is as asked. */
  shade?: StepShading
  /** The rule that deduces them, and where. */
  rule?: { id: string; at: number }
}

export interface Step {
  title: string
  text: string
  /** Shown once the step is done. */
  praise?: string
  board?: StepBoard
  /** Rule to illustrate instead of an interactive board. */
  example?: string
  /** "Why?" demo to offer when the board names no rule. */
  why?: string
}
