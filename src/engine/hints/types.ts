import type { Mark } from '../puzzle'
import type { Chain } from '../rules/types'

export interface Placement {
  edge: number
  mark: Mark
}

/** What to highlight on the board: cells, dots, and existing marks that matter. */
export interface Highlight {
  cells: number[]
  dots: number[]
  edges: number[]
}

/** A rectangle in board units (one unit is one cell). */
export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** One rule step inside a 50/50. */
export interface ChainStep {
  ruleId: string
  moves: Placement[]
  cells: number[]
}

interface Base {
  /** Where to look. */
  focus: Box
  /** Marks the hint places when applied (one undoable move). */
  moves: Placement[]
}

/** Some of the player's marks are wrong: they are cleared when applied. */
export interface MistakeHint extends Base {
  kind: 'mistake'
  wrong: number[]
}

/**
 * One rule applied on the player's board. `prep` are plain crosses (finished
 * numbers and dots, dead ends) the player had not placed yet that this step
 * needs; they are placed with it.
 */
export interface RuleHint extends Base {
  kind: 'rule'
  ruleId: string
  prep: Placement[]
  show: Highlight
  chain?: Chain
}

/** No rule applies: assume one mark, follow the rules to a contradiction, so the other mark is right. */
export interface FiftyHint extends Base {
  kind: 'fifty'
  prep: Placement[]
  assume: Placement
  steps: ChainStep[]
  /** What breaks at the end of the chain, and why. */
  broken: Highlight & { reason: string }
}

export type Hint = MistakeHint | RuleHint | FiftyHint
