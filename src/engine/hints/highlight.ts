import type { Grid } from '../grid'
import { LINE, UNKNOWN, type Ctx } from '../rules/index'
import type { Found } from './scan'
import type { Box, Highlight, Placement } from './types'

const cellXY = (g: Grid, c: number) => [c % g.w, Math.floor(c / g.w)]
const dotXY = (g: Grid, d: number) => [d % (g.w + 1), Math.floor(d / (g.w + 1))]

/** Marked edges around cells (their sides and the other edges at their corners) and at dots. */
function marksAround(ctx: Ctx, cells: number[], dots: number[]): number[] {
  const { g, m } = ctx
  const out = new Set<number>()
  const atDot = (d: number) => {
    for (let i = d * 4; i < d * 4 + 4; i++) if (g.dotEdges[i] >= 0 && m[g.dotEdges[i]] !== UNKNOWN) out.add(g.dotEdges[i])
  }
  for (const c of cells) {
    for (let i = c * 4; i < c * 4 + 4; i++) if (m[g.cellEdges[i]] !== UNKNOWN) out.add(g.cellEdges[i])
    for (let k = 0; k < 4; k++) atDot(g.corners[(c * 4 + k) * 5])
  }
  for (const d of dots) atDot(d)
  return [...out]
}

/** The line piece that ends at dot `d`, as edges. */
function pieceFrom(ctx: Ctx, d: number): number[] {
  const { g, m } = ctx
  const out: number[] = []
  let prev = -1, cur = d
  for (;;) {
    let next = -1
    for (let i = cur * 4; i < cur * 4 + 4; i++) {
      const e = g.dotEdges[i]
      if (e >= 0 && e !== prev && m[e] === LINE) next = e
    }
    if (next < 0 || out.length > g.edges) return out
    out.push(next)
    prev = next
    cur = g.edgeDots[2 * next] === cur ? g.edgeDots[2 * next + 1] : g.edgeDots[2 * next]
  }
}

/**
 * Inside and outside: the cells linking the two sides of `edge` through marked
 * edges (crosses join a side, lines switch it), found by a breadth-first walk.
 */
function sidePath(ctx: Ctx, edge: number): { cells: number[]; edges: number[] } {
  const { g, m } = ctx
  const OUT = g.cells
  const side = (e: number, i: number) => (g.edgeCells[2 * e + i] < 0 ? OUT : g.edgeCells[2 * e + i])
  const from = side(edge, 0), to = side(edge, 1)
  const via = new Int32Array(g.cells + 1).fill(-2)
  via[from] = -1
  const queue = [from]
  const edgesOf = (n: number): number[] => {
    if (n !== OUT) return Array.from(g.cellEdges.subarray(n * 4, n * 4 + 4))
    const out: number[] = []
    for (let e = 0; e < g.edges; e++) if (g.edgeCells[2 * e] < 0 || g.edgeCells[2 * e + 1] < 0) out.push(e)
    return out
  }
  while (queue.length && via[to] === -2) {
    const n = queue.shift()!
    for (const e of edgesOf(n)) {
      if (m[e] === UNKNOWN) continue
      const a = side(e, 0), b = side(e, 1)
      const next = a === n ? b : a
      if (via[next] !== -2) continue
      via[next] = e
      queue.push(next)
    }
  }
  const cells: number[] = [], edges: number[] = []
  for (let n = to; via[n] >= 0; ) {
    if (n !== OUT) cells.push(n)
    const e = via[n]
    edges.push(e)
    n = side(e, 0) === n ? side(e, 1) : side(e, 0)
  }
  if (from !== OUT) cells.push(from)
  return { cells: cells.reverse(), edges: edges.reverse() }
}

/** What to highlight for a rule step, and the marks it places (one edge for whole-board rules). */
export function explainFound(ctx: Ctx, f: Found): { show: Highlight; moves: Placement[] } {
  const { rule, at, d } = f
  if (rule.id === 'inside-outside') {
    const move = d.edges[0]
    const path = sidePath(ctx, move.edge)
    return { show: { cells: path.cells, dots: [], edges: path.edges }, moves: [move] }
  }
  if (d.section) return { show: { cells: [], dots: d.section.dots, edges: d.section.walls }, moves: d.edges }
  if (d.chain) return { show: { cells: d.cells, dots: d.chain.dots, edges: d.chain.evidence }, moves: d.edges }
  const dots = rule.scope === 'dot' ? [at] : []
  if (rule.id === 'no-early-loop') {
    dots.push(ctx.end[at])
    return { show: { cells: [], dots, edges: pieceFrom(ctx, at) }, moves: d.edges }
  }
  return { show: { cells: d.cells, dots, edges: marksAround(ctx, d.cells, dots) }, moves: d.edges }
}

/** The smallest box holding everything highlighted and placed. */
export function boxOf(g: Grid, show: Partial<Highlight>, placements: Placement[] = []): Box {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const add = (x: number, y: number) => {
    b.x0 = Math.min(b.x0, x)
    b.y0 = Math.min(b.y0, y)
    b.x1 = Math.max(b.x1, x)
    b.y1 = Math.max(b.y1, y)
  }
  for (const c of show.cells ?? []) {
    const [x, y] = cellXY(g, c)
    add(x, y)
    add(x + 1, y + 1)
  }
  for (const d of show.dots ?? []) add(...(dotXY(g, d) as [number, number]))
  for (const e of [...(show.edges ?? []), ...placements.map((p) => p.edge)]) {
    add(...(dotXY(g, g.edgeDots[2 * e]) as [number, number]))
    add(...(dotXY(g, g.edgeDots[2 * e + 1]) as [number, number]))
  }
  return b.x0 === Infinity ? { x0: 0, y0: 0, x1: g.w, y1: g.h } : b
}

/** Is edge `e` inside the box grown by `pad`? */
export function edgeIn(g: Grid, e: number, box: Box, pad: number): boolean {
  for (const d of [g.edgeDots[2 * e], g.edgeDots[2 * e + 1]]) {
    const [x, y] = dotXY(g, d)
    if (x < box.x0 - pad || x > box.x1 + pad || y < box.y0 - pad || y > box.y1 + pad) return false
  }
  return true
}
