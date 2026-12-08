import type { Allowance } from './difficulty'
import { getGrid, type Grid } from './grid'
import type { Mark, Puzzle } from './puzzle'
import { isSolved } from './rules'
import { CROSS, LINE, LOOKAHEAD_RULE, RULES, type Ctx, type Deduction, type Rule } from './rules/index'

/**
 * Human-style solver: applies named rules, easiest level first, and only when
 * no rule applies tries the shortest available 50/50 (assume a mark, follow the
 * rules a few steps, find a contradiction). No nested guessing.
 *
 * Every rule is sound, so if this solver decides every edge, the puzzle has
 * exactly one solution.
 */

export interface SolveResult {
  solved: boolean
  /** Final marks (0 where still unknown). */
  marks: Uint8Array
  /** Rule ids in order of first use. */
  rulesUsed: string[]
  /** Highest rule level used, -1 if none. */
  maxLevel: number
  /** Length of each 50/50 taken, in order. */
  lookaheads: number[]
  /** Times a chain was needed. */
  chains: number
}

// Trail entry kinds for undoing look-ahead trials.
const T_M = 0, T_DEG = 1, T_END = 2, T_LEN = 3, T_UNKNOWN = 4, T_LINES = 5, T_CLOSED = 6

interface Queue {
  items: number[]
  head: number
  inQ: Uint8Array
}

export class Solver implements Ctx {
  g: Grid
  clue: Int8Array
  m: Uint8Array
  deg: Uint8Array
  end: Int32Array
  len: Int32Array
  lines = 0
  unknown: number
  closed = false

  private allow: Allowance
  private puzzle: Puzzle
  private trail: number[] = []
  private logging = false
  private queues: Queue[]
  private dotRules: Rule[][]
  private cellRules: Rule[][]
  private boardRules: Rule[]
  private stamp: Int32Array
  private stampN = 0
  // 50/50 cache: a trial that found nothing stays fruitless until a mark changes near where it reached.
  private clock = 1
  private changed: Int32Array // per dot: clock of its last change outside trials
  private tried: Int32Array // per (edge, value): clock when it last found nothing, 0 = never
  private triedBudget: Int32Array
  private triedBox: Int16Array // 4 per (edge, value): dot box the trial reached
  private box = [0, 0, 0, 0]

  rulesUsed: string[] = []
  maxLevel = -1
  lookaheads: number[] = []
  chains = 0

  /**
   * `from`, if given, is a solved-as-far-as-possible position for a subset of
   * this puzzle's clues; its marks stay valid here, so solving continues from it.
   */
  constructor(p: Puzzle, allow: Allowance, from?: Solver) {
    this.puzzle = p
    this.allow = allow
    const g = (this.g = getGrid(p.width, p.height))
    this.clue = Int8Array.from(p.clues, (c) => (c == null ? -1 : c))
    this.m = new Uint8Array(g.edges)
    this.deg = new Uint8Array(g.dots)
    this.end = new Int32Array(g.dots)
    this.len = new Int32Array(g.dots)
    this.unknown = g.edges
    this.stamp = new Int32Array(g.edges)
    this.changed = new Int32Array(g.dots)
    this.tried = new Int32Array(g.edges * 2)
    this.triedBudget = new Int32Array(g.edges * 2)
    this.triedBox = new Int16Array(g.edges * 8)
    const levels = allow.level + 1
    const usable = RULES.filter((r) => r.level <= allow.level)
    this.dotRules = Array.from({ length: levels }, (_, l) => usable.filter((r) => r.level === l && r.scope === 'dot'))
    this.cellRules = Array.from({ length: levels }, (_, l) => usable.filter((r) => r.level === l && r.scope === 'cell'))
    this.boardRules = usable.filter((r) => r.scope === 'board' && !r.explainOnly)
    this.queues = Array.from({ length: levels }, () => ({ items: [], head: 0, inQ: new Uint8Array(g.dots) }))
    if (!from) {
      for (let d = 0; d < g.dots; d++) this.enqueueAll(d)
      return
    }
    this.m.set(from.m)
    this.deg.set(from.deg)
    this.end.set(from.end)
    this.len.set(from.len)
    this.lines = from.lines
    this.unknown = from.unknown
    this.closed = from.closed
    this.rulesUsed = [...from.rulesUsed]
    this.maxLevel = from.maxLevel
    this.lookaheads = [...from.lookaheads]
    this.chains = from.chains
    for (let c = 0; c < g.cells; c++)
      if (this.clue[c] !== from.clue[c]) {
        const x = c % g.w, y = (c - x) / g.w, W = g.w + 1
        for (const d of [y * W + x, y * W + x + 1, (y + 1) * W + x, (y + 1) * W + x + 1]) this.enqueueAll(d)
      }
    // Board rules and level-2 piece checks see the whole board; recheck piece ends too.
    for (let d = 0; d < g.dots; d++) if (this.deg[d] === 1) this.enqueueAll(d)
  }

  /**
   * Continue from an arbitrary position (marks with their line pieces), only
   * looking around `dots` at first. Used to test one area with the rest of the
   * board already known.
   */
  startFrom(ctx: Ctx, dots: Iterable<number>): this {
    this.m.set(ctx.m)
    this.deg.set(ctx.deg)
    this.end.set(ctx.end)
    this.len.set(ctx.len)
    this.lines = ctx.lines
    let unknown = 0
    for (let e = 0; e < this.g.edges; e++) if (ctx.m[e] === 0) unknown++
    this.unknown = unknown
    this.clearQueues()
    for (const d of dots) this.enqueueAll(d)
    return this
  }

  run(): SolveResult {
    let ok = true
    while (this.unknown > 0 && !this.closed) {
      let d = this.step(false)
      if (!d && this.allow.lookLength > 0 && this.lookaheads.length < this.allow.lookCount) d = this.lookahead()
      if (!d) break
      if (d.conflict || !this.apply(d)) {
        ok = false
        break
      }
      this.record(d)
    }
    const marks = Array.from(this.m, (v) => (v === LINE ? 1 : 2)) as Mark[]
    return {
      solved: ok && (this.unknown === 0 || this.closed) && isSolved(this.puzzle, marks),
      marks: this.m,
      rulesUsed: this.rulesUsed,
      maxLevel: this.maxLevel,
      lookaheads: this.lookaheads,
      chains: this.chains,
    }
  }

  private record(d: Deduction) {
    if (d.chain) this.chains++
    if (!this.rulesUsed.includes(d.ruleId)) this.rulesUsed.push(d.ruleId)
    if (d.ruleId === LOOKAHEAD_RULE.id) this.lookaheads.push(d.length!)
    else this.maxLevel = Math.max(this.maxLevel, RULES.find((r) => r.id === d.ruleId)!.level)
  }

  // ---- marks and line pieces ----

  private log(kind: number, idx: number, old: number) {
    if (this.logging) this.trail.push(kind, idx, old)
  }

  private undo(to: number) {
    const t = this.trail
    while (t.length > to) {
      const old = t.pop()!, idx = t.pop()!, kind = t.pop()!
      if (kind === T_M) this.m[idx] = old
      else if (kind === T_DEG) this.deg[idx] = old
      else if (kind === T_END) this.end[idx] = old
      else if (kind === T_LEN) this.len[idx] = old
      else if (kind === T_UNKNOWN) this.unknown = old
      else if (kind === T_LINES) this.lines = old
      else this.closed = old === 1
    }
  }

  private setEnd(d: number, other: number, n: number) {
    this.log(T_END, d, this.end[d])
    this.log(T_LEN, d, this.len[d])
    this.end[d] = other
    this.len[d] = n
  }

  /** Places a mark; false if it breaks the position. */
  private set(e: number, v: number): boolean {
    const cur = this.m[e]
    if (cur !== 0) return cur === v
    if (v === LINE && this.closed) return false
    const g = this.g
    this.log(T_M, e, 0)
    this.log(T_UNKNOWN, 0, this.unknown)
    this.m[e] = v
    this.unknown--
    const a = g.edgeDots[2 * e], b = g.edgeDots[2 * e + 1]
    if (this.logging) {
      this.grow(a)
      this.grow(b)
    } else {
      this.changed[a] = this.changed[b] = ++this.clock
    }
    this.enqueueAll(a)
    this.enqueueAll(b)
    if (v === CROSS) return true

    const ea = this.deg[a] === 0 ? a : this.end[a]
    const eb = this.deg[b] === 0 ? b : this.end[b]
    const la = this.deg[a] === 0 ? 0 : this.len[a]
    const lb = this.deg[b] === 0 ? 0 : this.len[b]
    this.log(T_DEG, a, this.deg[a])
    this.log(T_DEG, b, this.deg[b])
    this.log(T_LINES, 0, this.lines)
    this.deg[a]++
    this.deg[b]++
    this.lines++
    if (this.deg[a] > 2 || this.deg[b] > 2) return false
    if (ea === b) {
      if (la + 1 !== this.lines) return false
      this.log(T_CLOSED, 0, 0)
      this.closed = true
      return true
    }
    const n = la + lb + 1
    this.setEnd(ea, eb, n)
    this.setEnd(eb, ea, n)
    if (this.queues.length > 2) {
      this.enqueue(2, ea)
      this.enqueue(2, eb)
    }
    return true
  }

  private apply(d: Deduction): boolean {
    for (const { edge, mark } of d.edges) if (!this.set(edge, mark)) return false
    return true
  }

  // ---- work queues: dots whose surroundings changed, one queue per rule level ----

  private enqueue(l: number, d: number) {
    const q = this.queues[l]
    if (q.inQ[d]) return
    q.inQ[d] = 1
    q.items.push(d)
  }

  private enqueueAll(d: number) {
    for (let l = 0; l < this.queues.length; l++) this.enqueue(l, d)
  }

  private clearQueues() {
    for (const q of this.queues) {
      for (let i = q.head; i < q.items.length; i++) q.inQ[q.items[i]] = 0
      q.items.length = 0
      q.head = 0
    }
  }

  private checkDot(l: number, d: number): Deduction | null {
    for (const r of this.dotRules[l]) {
      const x = r.find(this, d)
      if (x) return x
    }
    const rules = this.cellRules[l]
    if (!rules.length) return null
    for (let i = d * 4; i < d * 4 + 4; i++) {
      const c = this.g.dotCells[i]
      if (c < 0) continue
      for (const r of rules) {
        const x = r.find(this, c)
        if (x) return x
      }
    }
    return null
  }

  /** The next deduction by the easiest rule that applies anywhere. */
  private step(trial: boolean): Deduction | null {
    for (let l = 0; l < this.queues.length; l++) {
      const q = this.queues[l]
      while (q.head < q.items.length) {
        const d = q.items[q.head]
        const x = this.checkDot(l, d)
        if (x) return x
        q.inQ[d] = 0
        q.head++
      }
      q.items.length = 0
      q.head = 0
    }
    if (!trial)
      for (const r of this.boardRules) {
        const x = r.find(this, -1)
        if (x) return x
      }
    return null
  }

  // ---- 50/50s ----

  /** Natural binary choices: where a line piece ends, and numbers with two open sides left. */
  private candidates(): number[] {
    const g = this.g
    const out: number[] = []
    const s = ++this.stampN
    const add = (e: number) => {
      if (e >= 0 && this.m[e] === 0 && this.stamp[e] !== s) {
        this.stamp[e] = s
        out.push(e)
      }
    }
    for (let d = 0; d < g.dots; d++) if (this.deg[d] === 1) for (let i = d * 4; i < d * 4 + 4; i++) add(g.dotEdges[i])
    for (let c = 0; c < g.cells; c++) {
      if (this.clue[c] < 0) continue
      let open = 0
      for (let i = c * 4; i < c * 4 + 4; i++) if (this.m[g.cellEdges[i]] === 0) open++
      if (open === 2) for (let i = c * 4; i < c * 4 + 4; i++) add(g.cellEdges[i])
    }
    return out
  }

  private grow(d: number) {
    const W = this.g.w + 1
    const x = d % W, y = (d - x) / W, b = this.box
    if (x < b[0]) b[0] = x
    if (y < b[1]) b[1] = y
    if (x > b[2]) b[2] = x
    if (y > b[3]) b[3] = y
  }

  /** Did any mark change near the dot box since `since`? Rules read about two cells around what they touch. */
  private changedNear(i: number, since: number): boolean {
    const W = this.g.w + 1, H = this.g.h + 1, M = 3, bx = this.triedBox
    const x0 = Math.max(0, bx[i * 4] - M), y0 = Math.max(0, bx[i * 4 + 1] - M)
    const x1 = Math.min(W - 1, bx[i * 4 + 2] + M), y1 = Math.min(H - 1, bx[i * 4 + 3] + M)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.changed[y * W + x] > since) return true
    return false
  }

  /** Steps until assuming `v` on `e` breaks, or 0 if it doesn't within `budget` steps. */
  private trial(e: number, v: number, budget: number): number {
    const slot = e * 2 + (v === LINE ? 0 : 1)
    if (this.tried[slot] && this.triedBudget[slot] >= budget && !this.changedNear(slot, this.tried[slot])) return 0
    const mark = this.trail.length
    const W = this.g.w + 1
    const a = this.g.edgeDots[2 * e]
    this.box[0] = this.box[2] = a % W
    this.box[1] = this.box[3] = Math.floor(a / W)
    let result = 0
    if (!this.set(e, v)) result = 1
    else
      for (let steps = 1; steps <= budget; steps++) {
        const d = this.step(true)
        if (!d) break
        if (d.conflict || !this.apply(d)) {
          result = steps
          break
        }
      }
    this.undo(mark)
    this.clearQueues()
    if (result === 0) {
      this.tried[slot] = this.clock
      this.triedBudget[slot] = budget
      this.triedBox.set(this.box, slot * 4)
    }
    return result
  }

  /** The shortest available 50/50, as a deduction of the opposite mark. */
  private lookahead(accept?: (p: { edge: number; mark: Mark }) => boolean): Deduction | null {
    let bestLen = this.allow.lookLength + 1
    let best: { edge: number; mark: Mark } | null = null
    this.logging = true
    outer: for (const e of this.candidates())
      for (const v of [LINE, CROSS]) {
        if (accept && !accept({ edge: e, mark: (v === LINE ? CROSS : LINE) as Mark })) continue
        const n = this.trial(e, v, bestLen - 1)
        if (n > 0 && n < bestLen) {
          bestLen = n
          best = { edge: e, mark: (v === LINE ? CROSS : LINE) as Mark }
          if (n === 1) break outer
        }
      }
    this.logging = false
    this.trail.length = 0
    return best && { ruleId: LOOKAHEAD_RULE.id, edges: [best], cells: [], length: bestLen }
  }

  /**
   * The shortest 50/50 from the current position, for hints: the assumed mark
   * and the rule steps that follow from it, the last of which breaks the position.
   */
  fiftyFifty(accept?: (p: { edge: number; mark: Mark }) => boolean): { assume: { edge: number; mark: Mark }; steps: Deduction[] } | null {
    const d = this.lookahead(accept)
    if (!d) return null
    const { edge, mark } = d.edges[0]
    const assume = { edge, mark: (mark === LINE ? CROSS : LINE) as Mark }
    const steps: Deduction[] = []
    this.logging = true
    if (this.set(edge, assume.mark))
      for (let i = 1; i <= d.length!; i++) {
        const x = this.step(true)
        if (!x) break
        steps.push(x)
        if (x.conflict || !this.apply(x)) break
      }
    this.undo(0)
    this.clearQueues()
    this.logging = false
    return { assume, steps }
  }
}

export function solveWith(p: Puzzle, allow: Allowance): SolveResult {
  return new Solver(p, allow).run()
}
