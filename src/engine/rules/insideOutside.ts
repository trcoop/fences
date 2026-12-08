import type { Grid } from '../grid'
import type { Mark } from '../puzzle'
import { CROSS, LINE, UNKNOWN, type Ctx, type Rule } from './types'

/** Per grid: the two cells beside each edge (the outside is one extra cell), and working arrays reused between calls. */
const build = (g: Grid) => ({
  sides: g.edgeCells.map((c) => (c < 0 ? g.cells : c)),
  parent: new Int32Array(g.cells + 1),
  par: new Uint8Array(g.cells + 1), // parity to parent
})

const tables = new WeakMap<Grid, ReturnType<typeof build>>()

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
    let t = tables.get(g)
    if (!t) tables.set(g, (t = build(g)))
    const { sides, parent, par } = t
    for (let i = 0; i <= g.cells; i++) parent[i] = i
    par.fill(0)
    // Root of `a` and a's parity to it, packed as root * 2 + parity; halves the path on the way.
    const find = (a: number): number => {
      let p = 0
      for (let up = parent[a]; up !== a; up = parent[a]) {
        const top = parent[up]
        if (top !== up) {
          par[a] ^= par[up]
          parent[a] = top
        }
        p ^= par[a]
        a = parent[a]
      }
      return a * 2 + p
    }

    for (let e = 0; e < g.edges; e++) {
      if (m[e] === UNKNOWN) continue
      const a = find(sides[2 * e]), b = find(sides[2 * e + 1])
      const p = (a ^ b) & 1
      const want = m[e] === LINE ? 1 : 0
      if (a >> 1 === b >> 1) {
        if (p !== want) return { ruleId: this.id, edges: [], cells: [], conflict: true }
        continue
      }
      parent[a >> 1] = b >> 1
      par[a >> 1] = p ^ want
    }
    const edges: { edge: number; mark: Mark }[] = []
    for (let e = 0; e < g.edges; e++) {
      if (m[e] !== UNKNOWN) continue
      const a = find(sides[2 * e]), b = find(sides[2 * e + 1])
      if (a >> 1 === b >> 1) edges.push({ edge: e, mark: (a ^ b) & 1 ? LINE : CROSS })
    }
    return edges.length ? { ruleId: this.id, edges, cells: [] } : null
  },
}
