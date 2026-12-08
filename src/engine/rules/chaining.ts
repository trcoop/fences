import type { Mark } from '../puzzle'
import { conclude, markOf } from './util'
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

/** A chain must pass through at least this many numbers; shorter steps are left to easier reasoning. */
const MIN_SPAN = 2

export const chaining: Rule = {
  id: 'chaining',
  name: 'Chaining',
  explain:
    'A corner with exactly one line stays that way across its dot, because the loop uses two edges there or none. A number then passes it to its far corner. Follow the chain to the edge it decides.',
  level: 3,
  scope: 'board',
  find(ctx: Ctx): Deduction | null {
    const { g, m, clue } = ctx
    const W = g.w + 1
    const n = g.dots * 2
    const parity = new Int8Array(n).fill(-1)
    const from = new Int32Array(n).fill(-1) // previous node, -1 for a starting corner
    const via = new Int32Array(n).fill(-1) // cell crossed from it
    const queue = new Int32Array(n)
    let tail = 0
    const edge = (d: number, diag: number, side: number, i: number) => g.dotEdges[d * 4 + CORNERS[diag][side][i]]
    const conflict = (): Deduction => ({ ruleId: 'chaining', edges: [], cells: [], conflict: true })

    // Corners already known.
    for (let node = 0; node < n; node++) {
      const d = node >> 1, diag = node & 1
      for (let side = 0; side < 2; side++) {
        const a = markOf(ctx, edge(d, diag, side, 0)), b = markOf(ctx, edge(d, diag, side, 1))
        if (a === UNKNOWN || b === UNKNOWN) continue
        const p = (a === LINE ? 1 : 0) ^ (b === LINE ? 1 : 0)
        if (parity[node] < 0) {
          parity[node] = p
          queue[tail++] = node
        } else if (parity[node] !== p) return conflict()
      }
    }

    for (let head = 0; head < tail; head++) {
      const node = queue[head]
      const d = node >> 1, diag = node & 1
      const x = d % W, y = (d - x) / W
      // The two cells this diagonal's corners belong to, and the dot at each one's far corner.
      for (let side = 0; side < 2; side++) {
        const dx = diag === 0 ? (side === 0 ? -1 : 1) : side === 0 ? 1 : -1
        const dy = side === 0 ? -1 : 1
        const fx = x + dx, fy = y + dy
        if (fx < 0 || fy < 0 || fx > g.w || fy > g.h) continue
        const c = Math.min(y, fy) * g.w + Math.min(x, fx)
        if (clue[c] < 0) continue
        const next = (fy * W + fx) * 2 + diag
        const p = parity[node] ^ (clue[c] & 1)
        if (parity[next] < 0) {
          parity[next] = p
          from[next] = node
          via[next] = c
          queue[tail++] = next
        } else if (parity[next] !== p) return conflict()
      }
    }

    // The shortest chain that decides something.
    for (let head = 0; head < tail; head++) {
      const node = queue[head]
      const d = node >> 1, diag = node & 1, p = parity[node]
      for (let side = 0; side < 2; side++) {
        const e = [edge(d, diag, side, 0), edge(d, diag, side, 1)]
        const v = [markOf(ctx, e[0]), markOf(ctx, e[1])]
        if (v[0] !== UNKNOWN && v[1] !== UNKNOWN) continue
        const cell = g.dotCells[d * 4 + (diag === 0 ? (side === 0 ? 0 : 3) : side === 0 ? 1 : 2)]
        const edges: { edge: number; mark: Mark }[] = []
        let uses = -1 // a number used to finish the chain
        if (v[0] !== UNKNOWN || v[1] !== UNKNOWN) {
          const i = v[0] === UNKNOWN ? 0 : 1
          edges.push({ edge: e[i], mark: ((v[1 - i] === LINE ? 1 : 0) ^ p ? LINE : CROSS) as Mark })
        } else if (p === 0 && cell >= 0 && (clue[cell] === 1 || clue[cell] === 3)) {
          const mark = (clue[cell] === 3 ? LINE : CROSS) as Mark
          edges.push({ edge: e[0], mark }, { edge: e[1], mark })
          uses = cell
        } else continue

        const cells: number[] = [], dots: number[] = [d]
        let at = node
        while (from[at] >= 0) {
          cells.push(via[at])
          at = from[at]
          dots.push(at >> 1)
        }
        cells.reverse()
        dots.reverse()
        if (uses >= 0 && !cells.includes(uses)) cells.push(uses)
        if (cells.length < MIN_SPAN) continue
        const start = at >> 1
        let evidence: number[] = []
        for (let s = 0; s < 2 && !evidence.length; s++) {
          const pair = [edge(start, at & 1, s, 0), edge(start, at & 1, s, 1)]
          if (pair.every((k) => markOf(ctx, k) !== UNKNOWN)) evidence = pair.filter((k) => k >= 0 && m[k] !== UNKNOWN)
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
      const cells = [c]
      let cx = x + dx, cy = y + dy
      while (cx >= 0 && cy >= 0 && cx < g.w && cy < g.h && clue[cy * g.w + cx] === 2) {
        cells.push(cy * g.w + cx)
        cx += dx
        cy += dy
      }
      if (cells.length < 2 || cx < 0 || cy < 0 || cx >= g.w || cy >= g.h || clue[cy * g.w + cx] !== 3) continue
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
