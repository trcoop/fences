import type { Grid } from '../grid'
import type { Mark } from '../puzzle'
import { conclude } from './util'
import { CROSS, LINE, UNKNOWN, type Ctx, type Deduction, type Rule } from './types'

/**
 * A "corner" is the two edges on one side of a dot (say up and left). Whether
 * exactly one of them is a line ("odd") travels across the board:
 *  - the loop uses 0 or 2 edges at a dot, so the opposite corner there matches;
 *  - across a numbered cell, opposite corners differ exactly when the number is odd.
 * So each dot has two nodes, one per diagonal, and numbered cells link them.
 * A breadth-first walk from the corners whose edges are known gives every node
 * its parity by the shortest path.
 */

/** Per diagonal, its two corners at a dot as slots of dotEdges (left, right, up, down). */
const CORNERS = [
  [[0, 2], [1, 3]], // up-left and down-right
  [[1, 2], [0, 3]], // up-right and down-left
]

/** The cell at each of those corners, as a slot of dotCells. */
const CELLS = [[0, 3], [1, 2]]

/** A chain must pass through at least this many numbers; shorter steps are left to easier reasoning. */
const MIN_SPAN = 2

/**
 * Per grid: each node's two corners (4 per node: side 0's edges, then side 1's),
 * the cell and next node beyond each (-1 off the board), and working arrays
 * reused between calls (this rule runs very often on big boards).
 */
function build(g: Grid) {
  const W = g.w + 1
  const n = g.dots * 2
  const edges = new Int32Array(n * 4)
  const cells = new Int32Array(n * 2)
  const nexts = new Int32Array(n * 2)
  for (let node = 0; node < n; node++) {
    const d = node >> 1, diag = node & 1
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 2; i++) {
        const e = g.dotEdges[d * 4 + CORNERS[diag][side][i]]
        edges[node * 4 + side * 2 + i] = e < 0 ? g.edges : e
      }
      const c = g.dotCells[d * 4 + CELLS[diag][side]]
      const x = (d % W) + (diag === side ? -1 : 1), y = Math.floor(d / W) + (side === 0 ? -1 : 1)
      cells[node * 2 + side] = c
      nexts[node * 2 + side] = c < 0 ? -1 : (y * W + x) * 2 + diag
    }
  }
  return {
    edges, cells, nexts,
    /** The board's marks, plus a cross standing in for edges off the board. */
    marks: new Uint8Array(g.edges + 1).fill(CROSS),
    parity: new Int8Array(n),
    from: new Int32Array(n), // previous node, -1 for a starting corner
    via: new Int32Array(n), // cell crossed from it
    depth: new Int32Array(n), // numbers passed from the starting corner
    queue: new Int32Array(n),
  }
}

const tables = new WeakMap<Grid, ReturnType<typeof build>>()

export const chaining: Rule = {
  id: 'chaining',
  name: 'Chaining',
  explain:
    'A corner with exactly one line stays that way across its dot, because the loop uses two edges there or none. A number then passes it to its far corner. Follow the chain to the edge it decides.',
  level: 3,
  scope: 'board',
  find(ctx: Ctx): Deduction | null {
    const { g, m, clue } = ctx
    let t = tables.get(g)
    if (!t) tables.set(g, (t = build(g)))
    const { edges: around, cells: cellAt, nexts, marks, parity, from, via, depth, queue } = t
    const n = g.dots * 2
    marks.set(m)
    parity.fill(-1)
    let tail = 0
    const conflict = (): Deduction => ({ ruleId: 'chaining', edges: [], cells: [], conflict: true })

    // Corners already known.
    for (let node = 0; node < n; node++)
      for (let i = node * 4; i < node * 4 + 4; i += 2) {
        const a = marks[around[i]], b = marks[around[i + 1]]
        if (a === UNKNOWN || b === UNKNOWN) continue
        const p = (a === LINE ? 1 : 0) ^ (b === LINE ? 1 : 0)
        if (parity[node] < 0) {
          parity[node] = p
          from[node] = -1
          depth[node] = 0
          queue[tail++] = node
        } else if (parity[node] !== p) return conflict()
      }

    for (let head = 0; head < tail; head++) {
      const node = queue[head]
      // The two cells this diagonal's corners belong to, and the dot at each one's far corner.
      for (let i = node * 2; i < node * 2 + 2; i++) {
        const c = cellAt[i]
        if (c < 0 || clue[c] < 0) continue
        const next = nexts[i]
        const p = parity[node] ^ (clue[c] & 1)
        if (parity[next] < 0) {
          parity[next] = p
          from[next] = node
          via[next] = c
          depth[next] = depth[node] + 1
          queue[tail++] = next
        } else if (parity[next] !== p) return conflict()
      }
    }

    // The shortest chain that decides something.
    for (let head = 0; head < tail; head++) {
      const node = queue[head]
      const p = parity[node]
      for (let side = 0; side < 2; side++) {
        const e0 = around[node * 4 + side * 2], e1 = around[node * 4 + side * 2 + 1]
        const v0 = marks[e0], v1 = marks[e1]
        if (v0 !== UNKNOWN && v1 !== UNKNOWN) continue
        let uses = -1 // a number used to finish the chain
        if (v0 === UNKNOWN && v1 === UNKNOWN) {
          const cell = cellAt[node * 2 + side]
          if (p !== 0 || cell < 0 || (clue[cell] !== 1 && clue[cell] !== 3)) continue
          uses = cell
        }
        // Too short, unless the finishing number makes up the span.
        const span = depth[node]
        if (span < MIN_SPAN && !(span === MIN_SPAN - 1 && uses >= 0 && via[node] !== uses)) continue

        const edges: { edge: number; mark: Mark }[] = []
        if (uses >= 0) {
          const mark = (clue[uses] === 3 ? LINE : CROSS) as Mark
          edges.push({ edge: e0, mark }, { edge: e1, mark })
        } else {
          const known = v0 === UNKNOWN ? v1 : v0
          edges.push({ edge: v0 === UNKNOWN ? e0 : e1, mark: ((known === LINE ? 1 : 0) ^ p ? LINE : CROSS) as Mark })
        }
        const cells: number[] = [], dots: number[] = [node >> 1]
        let at = node
        while (from[at] >= 0) {
          cells.push(via[at])
          at = from[at]
          dots.push(at >> 1)
        }
        cells.reverse()
        dots.reverse()
        if (uses >= 0 && !cells.includes(uses)) cells.push(uses)
        let evidence: number[] = []
        for (let i = at * 4; i < at * 4 + 4 && !evidence.length; i += 2) {
          const pair = [around[i], around[i + 1]]
          if (pair.every((k) => marks[k] !== UNKNOWN)) evidence = pair.filter((k) => k < g.edges)
        }
        return { ruleId: 'chaining', edges, cells, chain: { dots, evidence, startOdd: parity[at] === 1, endOdd: p === 1 } }
      }
    }
    return threes(ctx)
  },
}

/**
 * Two 3s on one diagonal with only 2s between. If one 3 had both lines in the
 * corner facing the other, each 2 would pass "no lines here, so both far sides"
 * along, leaving the other 3 only two sides. So each 3 has its two outer sides.
 */
function threes(ctx: Ctx): Deduction | null {
  const { g, clue } = ctx
  for (let c = 0; c < g.cells; c++) {
    if (clue[c] !== 3) continue
    const x = c % g.w, y = (c - x) / g.w
    for (let k = 0; k < 4; k++) {
      // The other 3 lies away from corner k.
      const dx = k % 2 === 0 ? 1 : -1, dy = k < 2 ? 1 : -1
      let cx = x + dx, cy = y + dy
      // At least one 2 between them.
      if (cx < 0 || cy < 0 || cx >= g.w || cy >= g.h || clue[cy * g.w + cx] !== 2) continue
      const cells = [c]
      while (cx >= 0 && cy >= 0 && cx < g.w && cy < g.h && clue[cy * g.w + cx] === 2) {
        cells.push(cy * g.w + cx)
        cx += dx
        cy += dy
      }
      if (cx < 0 || cy < 0 || cx >= g.w || cy >= g.h || clue[cy * g.w + cx] !== 3) continue
      cells.push(cy * g.w + cx)
      const i = (c * 4 + k) * 5
      const outer = [g.corners[i + 1], g.corners[i + 2]]
      const dots = cells.slice(1).map((n) => {
        const nx = n % g.w, ny = (n - nx) / g.w
        return (ny + (dy < 0 ? 1 : 0)) * (g.w + 1) + nx + (dx < 0 ? 1 : 0)
      })
      const d = conclude(ctx, 'chaining', cells, outer.map((e) => [e, LINE]))
      if (d) return d.conflict ? d : { ...d, chain: { dots: [g.corners[i], ...dots], evidence: [], threes: true } }
    }
  }
  return null
}
