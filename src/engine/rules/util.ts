import type { Mark } from '../puzzle'
import { CROSS, LINE, UNKNOWN, type Ctx, type Deduction } from './types'

/** Mark of an edge; a missing edge (off the board) counts as a cross. */
export const markOf = (ctx: Ctx, e: number) => (e < 0 ? CROSS : ctx.m[e])

/**
 * Turns a rule's conclusions into a deduction: null if nothing new,
 * a conflict if a conclusion disagrees with an existing mark.
 */
export function conclude(ctx: Ctx, ruleId: string, cells: number[], marks: [number, Mark][]): Deduction | null {
  const edges: { edge: number; mark: Mark }[] = []
  for (const [e, mark] of marks) {
    const cur = markOf(ctx, e)
    if (cur === UNKNOWN) edges.push({ edge: e, mark })
    else if (cur !== mark) return { ruleId, edges: [], cells, conflict: true }
  }
  return edges.length ? { ruleId, edges, cells } : null
}

export const conflict = (ruleId: string, cells: number[]): Deduction => ({ ruleId, edges: [], cells, conflict: true })

/**
 * Counts over 4 edges starting at `list[at]` (a cell's or dot's edges):
 * lines + 8 * unknowns, packed in one number to avoid allocating.
 */
export function count4(m: Uint8Array, list: Int32Array, at: number): number {
  let n = 0
  for (let i = at; i < at + 4; i++) {
    const e = list[i]
    if (e < 0) continue
    const v = m[e]
    if (v === LINE) n++
    else if (v === UNKNOWN) n += 8
  }
  return n
}

/** The still-unknown edges among 4 starting at `list[at]`, all given one mark. */
export function openEdges(m: Uint8Array, list: Int32Array, at: number, mark: Mark): { edge: number; mark: Mark }[] {
  const out: { edge: number; mark: Mark }[] = []
  for (let i = at; i < at + 4; i++) {
    const e = list[i]
    if (e >= 0 && m[e] === UNKNOWN) out.push({ edge: e, mark })
  }
  return out
}

export const cellEdgesOf = (ctx: Ctx, c: number) => ctx.g.cellEdges.subarray(c * 4, c * 4 + 4)
export const dotEdgesOf = (ctx: Ctx, d: number) => ctx.g.dotEdges.subarray(d * 4, d * 4 + 4)

/** Corner k of cell c: its dot, the cell's two edges there, and the two other edges at that dot. */
export function corner(ctx: Ctx, c: number, k: number) {
  const i = (c * 4 + k) * 5
  const co = ctx.g.corners
  return { dot: co[i], a: co[i + 1], b: co[i + 2], o1: co[i + 3], o2: co[i + 4] }
}

export const opposite = (v: number): Mark => (v === LINE ? CROSS : LINE)
