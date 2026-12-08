import type { Mark } from '../puzzle'
import { CROSS, LINE, UNKNOWN, type Ctx, type Rule } from './types'

/**
 * Every cell is inside or outside the loop, and the board's surroundings are outside.
 * A line separates opposite sides; a cross joins the same side. When two neighbouring
 * cells are already linked by such steps, the edge between them is decided.
 */
export const insideOutside: Rule = {
  id: 'inside-outside',
  name: 'Inside and outside',
  explain:
    'Cells on the same side of the loop are never split by a line; cells on opposite sides always are. Following lines and crosses shows these two cells are on the same (or opposite) side.',
  level: 2,
  scope: 'board',
  find(ctx: Ctx) {
    const { g, m } = ctx
    const n = g.cells + 1 // last node is the outside
    const parent = new Int32Array(n)
    const par = new Uint8Array(n) // parity to parent
    for (let i = 0; i < n; i++) parent[i] = i
    const find = (a: number): number => {
      let root = a, p = 0
      while (parent[root] !== root) { p ^= par[root]; root = parent[root] }
      // Path compression with parity.
      let cur = a, cp = p
      while (parent[cur] !== root) {
        const next = parent[cur], np = cp ^ par[cur]
        parent[cur] = root
        par[cur] = cp
        cur = next
        cp = np
      }
      return root
    }
    const parity = (a: number) => { let p = 0; while (parent[a] !== a) { p ^= par[a]; a = parent[a] } return p }
    const side = (e: number, i: number) => { const c = g.edgeCells[2 * e + i]; return c < 0 ? g.cells : c }

    for (let e = 0; e < g.edges; e++) {
      if (m[e] === UNKNOWN) continue
      const a = side(e, 0), b = side(e, 1)
      const ra = find(a), rb = find(b)
      const want = m[e] === LINE ? 1 : 0
      const p = parity(a) ^ parity(b)
      if (ra === rb) {
        if (p !== want) return { ruleId: this.id, edges: [], cells: [], conflict: true }
        continue
      }
      parent[ra] = rb
      par[ra] = p ^ want
    }
    const edges: { edge: number; mark: Mark }[] = []
    for (let e = 0; e < g.edges; e++) {
      if (m[e] !== UNKNOWN) continue
      const a = side(e, 0), b = side(e, 1)
      if (find(a) !== find(b)) continue
      edges.push({ edge: e, mark: parity(a) !== parity(b) ? LINE : CROSS })
    }
    return edges.length ? { ruleId: this.id, edges, cells: [] } : null
  },
}
