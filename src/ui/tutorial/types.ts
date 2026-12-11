import type { Placement } from '../../engine/hints/types'
import type { Mark, Puzzle } from '../../engine/puzzle'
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
