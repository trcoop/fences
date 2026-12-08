import type { Grid } from '../grid'
import type { Mark } from '../puzzle'

export const UNKNOWN = 0
export const LINE = 1
export const CROSS = 2

/** Read-only view of a board position that rules reason about. */
export interface Ctx {
  g: Grid
  /** Clue per cell, -1 for none. */
  clue: Int8Array
  /** Mark per edge: 0 unknown, 1 line, 2 cross. */
  m: Uint8Array
  /** Lines at each dot. */
  deg: Uint8Array
  /** For a dot at the end of a line piece: the dot at the piece's other end. */
  end: Int32Array
  /** For a dot at the end of a line piece: the piece's number of lines. */
  len: Int32Array
  /** Total lines on the board. */
  lines: number
}

export interface Chain {
  dots: number[]
  /** The known edges the chain starts from. */
  evidence: number[]
  /** Exactly one line in the corner at the start, and at the end. */
  startOdd?: boolean
  endOdd?: boolean
  /** The pattern of two diagonal 3s with 2s between, which needs no known edge. */
  threes?: boolean
}

/** A walled-off group of dots, for "even ends". */
export interface Section {
  dots: number[]
  /** Dots inside where a line stops. */
  ends: number[]
  /** Marked edges leading out of it. */
  walls: number[]
}

/** One step of reasoning: marks to place, and the cells it is about (for hints). */
export interface Deduction {
  ruleId: string
  edges: { edge: number; mark: Mark }[]
  cells: number[]
  /** The rule's reasoning applies, but an existing mark already disagrees: the position is broken. */
  conflict?: boolean
  /** For chains: the dots passed, from the known corner to the decided one. */
  chain?: Chain
  section?: Section
  /** For look-aheads: rule steps from the assumption to the contradiction. */
  length?: number
}

export interface Rule {
  id: string
  name: string
  /** One or two plain sentences, for hints. */
  explain: string
  /** Lowest difficulty (index into DIFFICULTIES) that may use it. */
  level: number
  /** Where to look: around one cell, one dot, or the whole board. */
  scope: 'cell' | 'dot' | 'board'
  /** Only for hints and lessons: another rule already makes every deduction it does. */
  explainOnly?: boolean
  find(ctx: Ctx, at: number): Deduction | null
}
