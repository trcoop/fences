import { cellEdges, dotEdges, dotIndex, edgeCount, edgeEnds, edgeIndex } from './board'
import type { Mark, Puzzle } from './puzzle'
import { isSolved } from './rules'

/**
 * Small complete solver: constraint propagation (clues, dot degree, no early
 * closed loop) plus backtracking. Used to prove that a puzzle has exactly one
 * solution. Not a human-style solver; that comes in milestone 2.
 */

const UNKNOWN = -1

interface Geometry {
  w: number
  h: number
  edges: number
  edgeDots: Int32Array // 2 per edge
  edgeCells: number[][] // clue cells touching each edge
  cellEdges: number[][]
  dotEdges: number[][]
  clues: (number | null)[]
}

interface State {
  e: Int8Array
  end: Int32Array // for a chain end dot: the dot at the chain's other end
  len: Int32Array // for a chain end dot: edges in its chain
  deg: Uint8Array
  on: number
  closed: boolean
}

function geometry(p: Puzzle): Geometry {
  const { width: w, height: h } = p
  const edges = edgeCount(w, h)
  const edgeDots = new Int32Array(edges * 2)
  const edgeCells: number[][] = Array.from({ length: edges }, () => [])
  for (let e = 0; e < edges; e++) {
    const [[ax, ay], [bx, by]] = edgeEnds(w, h, e)
    edgeDots[2 * e] = dotIndex(w, ax, ay)
    edgeDots[2 * e + 1] = dotIndex(w, bx, by)
  }
  const cells: number[][] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ce = cellEdges(w, h, x, y)
      cells.push(ce)
      if (p.clues[y * w + x] != null) for (const e of ce) edgeCells[e].push(y * w + x)
    }
  const dots: number[][] = []
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) dots.push(dotEdges(w, h, x, y))
  return { w, h, edges, edgeDots, edgeCells, cellEdges: cells, dotEdges: dots, clues: p.clues }
}

class Search {
  nodes = 0
  found = 0
  first: Mark[] | null = null
  queue: number[] = []
  private g: Geometry
  private p: Puzzle
  private limit: number
  private maxNodes: number

  constructor(p: Puzzle, limit: number, maxNodes: number) {
    this.p = p
    this.g = geometry(p)
    this.limit = limit
    this.maxNodes = maxNodes
  }

  /** `fixed`: marks every counted solution must agree with. */
  run(fixed?: ArrayLike<Mark>): void {
    const g = this.g
    const dots = (g.w + 1) * (g.h + 1)
    const st: State = {
      e: new Int8Array(g.edges).fill(UNKNOWN),
      end: new Int32Array(dots),
      len: new Int32Array(dots),
      deg: new Uint8Array(dots),
      on: 0,
      closed: false,
    }
    for (let c = 0; c < g.cellEdges.length; c++) if (!this.checkCell(st, c)) return
    for (let d = 0; d < dots; d++) if (!this.checkDot(st, d)) return
    for (let e = 0; e < (fixed?.length ?? 0); e++) if (fixed![e] && !this.set(st, e, fixed![e] === 1 ? 1 : 0)) return
    this.search(st)
  }

  private set(st: State, e: number, v: 0 | 1): boolean {
    const cur = st.e[e]
    if (cur !== UNKNOWN) return cur === v
    if (v === 1 && st.closed) return false
    st.e[e] = v
    this.queue.push(e)
    if (v === 0) return true

    const g = this.g
    const a = g.edgeDots[2 * e]
    const b = g.edgeDots[2 * e + 1]
    const ea = st.deg[a] === 0 ? a : st.end[a]
    const eb = st.deg[b] === 0 ? b : st.end[b]
    const la = st.deg[a] === 0 ? 0 : st.len[a]
    const lb = st.deg[b] === 0 ? 0 : st.len[b]
    st.deg[a]++
    st.deg[b]++
    st.on++
    if (st.deg[a] > 2 || st.deg[b] > 2) return false

    if (ea === b) {
      // Closing a loop: it must hold every line, and then nothing else can be a line.
      if (la + 1 !== st.on) return false
      st.closed = true
      for (let i = 0; i < g.edges; i++) if (st.e[i] === UNKNOWN) this.set(st, i, 0)
      return true
    }
    const n = la + lb + 1
    st.end[ea] = eb
    st.end[eb] = ea
    st.len[ea] = n
    st.len[eb] = n
    // Joining the chain's two ends early would close a loop that misses other lines.
    if (n !== st.on) {
      const between = this.edgeBetween(ea, eb)
      if (between >= 0 && st.e[between] === UNKNOWN) return this.set(st, between, 0)
    }
    return true
  }

  private edgeBetween(a: number, b: number): number {
    const W = this.g.w + 1
    const ax = a % W, ay = Math.floor(a / W), bx = b % W, by = Math.floor(b / W)
    if (ay === by && Math.abs(ax - bx) === 1) return edgeIndex(this.g.w, this.g.h, 'h', Math.min(ax, bx), ay)
    if (ax === bx && Math.abs(ay - by) === 1) return edgeIndex(this.g.w, this.g.h, 'v', ax, Math.min(ay, by))
    return -1
  }

  private checkCell(st: State, c: number): boolean {
    const clue = this.g.clues[c]
    if (clue == null) return true
    const es = this.g.cellEdges[c]
    let on = 0, unk = 0
    for (const e of es) {
      if (st.e[e] === 1) on++
      else if (st.e[e] === UNKNOWN) unk++
    }
    if (on > clue || on + unk < clue) return false
    if (unk === 0) return true
    if (on === clue) {
      for (const e of es) if (st.e[e] === UNKNOWN && !this.set(st, e, 0)) return false
    } else if (on + unk === clue) {
      for (const e of es) if (st.e[e] === UNKNOWN && !this.set(st, e, 1)) return false
    }
    return true
  }

  private checkDot(st: State, d: number): boolean {
    const es = this.g.dotEdges[d]
    let on = 0, unk = 0, lastUnk = -1
    for (const e of es) {
      if (st.e[e] === 1) on++
      else if (st.e[e] === UNKNOWN) { unk++; lastUnk = e }
    }
    if (on > 2) return false
    if (unk === 0) return on !== 1
    if (on === 2) {
      for (const e of es) if (st.e[e] === UNKNOWN && !this.set(st, e, 0)) return false
    } else if (on === 1 && unk === 1) {
      return this.set(st, lastUnk, 1)
    } else if (on === 0 && unk === 1) {
      return this.set(st, lastUnk, 0)
    }
    return true
  }

  private propagate(st: State): boolean {
    const g = this.g
    while (this.queue.length) {
      const e = this.queue.pop()!
      for (const c of g.edgeCells[e]) if (!this.checkCell(st, c)) return false
      if (!this.checkDot(st, g.edgeDots[2 * e])) return false
      if (!this.checkDot(st, g.edgeDots[2 * e + 1])) return false
    }
    return true
  }

  private pick(st: State): number {
    const g = this.g
    // Prefer extending an open chain: few choices and quick contradictions.
    for (let d = 0; d < st.deg.length; d++) {
      if (st.deg[d] !== 1) continue
      for (const e of g.dotEdges[d]) if (st.e[e] === UNKNOWN) return e
    }
    for (let e = 0; e < g.edges; e++) if (st.e[e] === UNKNOWN) return e
    return -1
  }

  private search(st: State): void {
    if (this.found >= this.limit || this.nodes > this.maxNodes) return
    this.nodes++
    const ok = this.propagate(st)
    this.queue.length = 0
    if (!ok) return
    const e = this.pick(st)
    if (e < 0) {
      const marks = Array.from(st.e, (v) => (v === 1 ? 1 : 2)) as Mark[]
      if (isSolved(this.p, marks)) {
        this.found++
        if (!this.first) this.first = marks
      }
      return
    }
    for (const v of [1, 0] as const) {
      const next: State = {
        e: st.e.slice(),
        end: st.end.slice(),
        len: st.len.slice(),
        deg: st.deg.slice(),
        on: st.on,
        closed: st.closed,
      }
      if (this.set(next, e, v)) this.search(next)
      else this.queue.length = 0
      if (this.found >= this.limit) return
    }
  }
}

/** Number of solutions, counting no further than `limit`. */
export function countSolutions(p: Puzzle, limit: number, fixed?: ArrayLike<Mark>): number {
  const s = new Search(p, limit, Infinity)
  s.run(fixed)
  return s.found
}

/** Like countSolutions, but gives up (returns null) after `maxNodes` search nodes. */
export function countSolutionsWithin(p: Puzzle, limit: number, maxNodes: number): number | null {
  const s = new Search(p, limit, maxNodes)
  s.run()
  return s.nodes > maxNodes ? null : s.found
}

/** One solution as marks (line or x on every edge), or null. */
export function solve(p: Puzzle): Mark[] | null {
  const s = new Search(p, 1, Infinity)
  s.run()
  return s.first
}

/** The only solution, or null if there is none, more than one, or the search gives up after `maxNodes`. */
export function uniqueSolutionWithin(p: Puzzle, maxNodes: number): Mark[] | null {
  const s = new Search(p, 2, maxNodes)
  s.run()
  return s.nodes > maxNodes || s.found !== 1 ? null : s.first
}
