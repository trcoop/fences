import { parseMarks } from '../hints/examples'
import type { Placement } from '../hints/types'
import { findProblems } from '../problems'
import type { Mark, Puzzle } from '../puzzle'
import type { WhyCase, WhyStep } from './why'

/** What one demo step draws. */
export interface WhyFrame {
  kind: WhyStep['kind']
  tag: string
  text: string
  puzzle: Puzzle
  marks: Mark[]
  /** Supposed marks and what they force. */
  assumed: Placement[]
  /** The right move, or what the arrangements share. */
  ghosts: Placement[]
  cells: number[]
  /** A chain's path, and the two edges it has reached. */
  trail?: number[]
  section?: number[]
  dots?: number[]
  /** Dots numbered 1, 2, 3… for counting. */
  numbers?: number[]
  reasons?: number[]
  bad?: { cells: number[]; dots: number[]; edges: number[] }
}

const TAG = { look: 'Look', suppose: 'Suppose…', force: 'Suppose… then', break: 'It breaks', arrange: 'Possible', shared: 'In every one', so: 'So' }

/** Edge indexes of a walk written as 'h 1,0 h 1,1'. */
export const walked = (w: number, h: number, walk: string) =>
  parseMarks(w, h, walk.replace(/(\d,\d)/g, '$1=l')).map((p) => p.edge)

export function whyFrames(cases: WhyCase[]): WhyFrame[] {
  return cases.flatMap(({ board, steps }) => {
    const { puzzle, marks } = board
    const { width: w, height: h } = puzzle
    const cell = ([x, y]: [number, number]) => y * w + x
    const dot = ([x, y]: [number, number]) => y * (w + 1) + x
    let assumed: Placement[] = []
    return steps.map((s) => {
      const f: WhyFrame = { kind: s.kind, tag: TAG[s.kind], text: s.text, puzzle, marks, assumed: [], ghosts: [], cells: [] }
      if (s.kind === 'look') {
        f.cells = (s.cells ?? []).map(cell)
        f.trail = s.trail?.map(dot)
        f.section = s.section?.map(dot)
        f.dots = s.dots?.map(dot)
        if (s.one) f.reasons = walked(w, h, s.one)
        if (s.walls) f.reasons = walked(w, h, s.walls)
        if (s.ends) f.dots = f.numbers = s.ends.map(dot)
      }
      if (s.kind === 'suppose') assumed = parseMarks(w, h, `${s.marks} ${s.trying ?? ''}`)
      if (s.kind === 'force') assumed = [...assumed, ...parseMarks(w, h, s.marks)]
      if (s.kind === 'suppose' || s.kind === 'force' || s.kind === 'break') f.assumed = assumed
      if (s.kind === 'arrange') f.assumed = parseMarks(w, h, s.marks)
      if (s.kind === 'shared' || s.kind === 'so') f.ghosts = parseMarks(w, h, s.marks)
      if (s.kind === 'break') {
        const all = marks.slice()
        for (const p of assumed) all[p.edge] = p.mark
        if (s.section) f.section = s.section.map(dot)
        if (s.ends) f.numbers = s.ends.map(dot)
        f.bad = { cells: (s.cells ?? []).map(cell), dots: [...(s.dots ?? []), ...(s.ends ?? [])].map(dot), edges: s.loop ? findProblems(puzzle, all).loop : s.odd ? walked(w, h, s.odd) : [] }
      }
      return f
    })
  })
}
