import { contextFor } from '../context'
import { findProblems } from '../problems'
import type { Mark, Puzzle } from '../puzzle'
import { isSolved } from '../rules'
import type { Ctx } from '../rules/index'
import { Solver } from '../solver'
import { boxOf, edgeIn, explainFound } from './highlight'
import { firstFind, trivialCrosses, type Allowed, type Found } from './scan'
import { sealedEdges } from './sealed'
import { RULES } from '../rules/index'
import { dotContinue } from '../rules/dotContinue'
import type { ChainStep, FiftyHint, Hint, Placement, RuleHint } from './types'

const withMarks = (marks: ArrayLike<Mark>, extra: Placement[]): Mark[] => {
  const out = Array.from(marks)
  for (const p of extra) out[p.edge] = p.mark
  return out
}

const rank = (f: Found | null) => (f ? RULES.indexOf(f.rule) : Infinity)

/**
 * The next hint for the player's board, or null when it is solved or no safe
 * step can be found. Wrong marks are never named (that is Check's job): with
 * `solution` (the puzzle's only solution) only moves agreeing with it are offered.
 * With `seal` (a real game, not a rule example) edges the loop can no longer use
 * count as already crossed, so hints never point at them.
 */
export function hintFor(p: Puzzle, marks: Mark[], solution: Mark[] | null, seal = solution !== null): Hint | null {
  if (isSolved(p, marks)) return null
  // With no solution to check against, a visibly broken board has no safe step.
  if (!solution && Object.values(findProblems(p, marks)).some((x) => x.length)) return null
  const real = contextFor(p, marks)
  const g = real.g
  const allowed: Allowed = (m) => !solution || solution[m.edge] === m.mark

  const sealed = (ctx: Ctx) => (seal ? sealedEdges(ctx).filter(allowed) : [])
  const known = withMarks(marks, sealed(real))
  const raw = contextFor(p, known)
  // Plain crosses the player hasn't placed yet: brought along with a step that needs them.
  const trivial: Placement[] = []
  let closed = raw
  for (;;) {
    const more = trivialCrosses(closed, allowed)
    if (!more.length) break
    trivial.push(...more)
    closed = contextFor(p, withMarks(closed.m as unknown as Mark[], more))
    const cut = sealed(closed)
    if (!cut.length) break
    closed = contextFor(p, withMarks(closed.m as unknown as Mark[], cut))
  }
  const onRaw = firstFind(raw, allowed)
  const onClosed = trivial.length ? firstFind(closed, allowed) : onRaw
  // Only highlight marks the player can see.
  const step = (h: RuleHint) => {
    const out = followLine(p, known, h, allowed)
    return { ...out, show: { ...out.show, edges: out.show.edges.filter((e) => marks[e] !== 0) } }
  }
  if (onRaw && rank(onRaw) <= rank(onClosed)) return step(ruleHint(p, raw, onRaw, []))
  if (onClosed) return step(ruleHint(p, raw, onClosed, trivial, closed))

  const fifty = fiftyHint(p, closed, trivial, allowed)
  if (fifty) return fifty
  if (trivial.length)
    return {
      kind: 'rule',
      ruleId: 'cell-done',
      prep: [],
      moves: trivial,
      show: { cells: [], dots: [], edges: [] },
      focus: boxOf(g, {}, trivial),
    }
  return null
}

/**
 * A rule hint. If the rule was found only after adding plain crosses (`closed`),
 * bring along just the nearby ones when they are enough, else all of them.
 */
function ruleHint(puzzle: Puzzle, raw: Ctx, f: Found, trivial: Placement[], closed?: Ctx): RuleHint {
  const g = raw.g
  let { show, moves } = explainFound(closed ?? raw, f)
  let prep: Placement[] = []
  if (trivial.length && closed) {
    const area = boxOf(g, show, moves)
    const near = trivial.filter((t) => edgeIn(g, t.edge, area, 1))
    const ctx = contextFor(puzzle, withMarks(raw.m as unknown as Mark[], near))
    const again = f.rule.find(ctx, f.at)
    const covers = again && !again.conflict && moves.every((mv) => again.edges.some((e) => e.edge === mv.edge && e.mark === mv.mark))
    prep = covers ? near : trivial
    show = { ...show, edges: show.edges.filter((e) => raw.m[e] !== 0) }
  }
  // With prep the shortest chain is found on the closed board, which is what `f` holds.
  return { kind: 'rule', ruleId: f.rule.id, prep, moves, show, chain: f.d.chain, section: f.d.section, focus: boxOf(g, show, moves) }
}

const MAX_FOLLOW = 40

/**
 * "Line must go on" one dot at a time is tedious: keep following the line while
 * each next dot has only one way onward (counting plain crosses), as one hint.
 */
function followLine(p: Puzzle, marks: Mark[], h: RuleHint, allowed: Allowed): RuleHint {
  if (h.ruleId !== dotContinue.id || h.moves.length !== 1) return h
  const g = contextFor(p, marks).g
  const moves = [...h.moves], prep = [...h.prep], dots = [...h.show.dots]
  let cur = withMarks(marks, [...prep, ...moves])
  let from = dots[0], edge = moves[0].edge
  for (let i = 0; i < MAX_FOLLOW; i++) {
    const dot = g.edgeDots[2 * edge] === from ? g.edgeDots[2 * edge + 1] : g.edgeDots[2 * edge]
    const ctx = contextFor(p, cur)
    const local = trivialCrosses(ctx, allowed).filter((t) => g.edgeDots[2 * t.edge] === dot || g.edgeDots[2 * t.edge + 1] === dot)
    const next = withMarks(cur, local)
    const d = dotContinue.find(contextFor(p, next), dot)
    if (!d || d.conflict || d.edges.length !== 1 || !allowed(d.edges[0])) break
    prep.push(...local)
    moves.push(d.edges[0])
    dots.push(dot)
    cur = withMarks(next, d.edges)
    from = dot
    edge = d.edges[0].edge
  }
  if (moves.length === 1) return h
  const show = { ...h.show, dots }
  return { ...h, prep, moves, show, focus: boxOf(g, show, moves) }
}

const BROKEN_REASONS = {
  cells: 'A number would end up with the wrong number of lines.',
  dots: 'A dot would get three lines, or a line would have nowhere to go.',
  loop: 'A loop would close too soon.',
}

function fiftyHint(p: Puzzle, closed: Ctx, trivial: Placement[], allowed: Allowed): FiftyHint | null {
  const solver = new Solver(p, { level: 4, lookLength: 12, lookCount: Infinity }).startFrom(closed, [])
  const ff = solver.fiftyFifty(allowed)
  if (!ff) return null
  const steps: ChainStep[] = ff.steps.map((s) => ({ ruleId: s.ruleId, moves: s.edges, cells: s.cells }))
  const after = withMarks(closed.m as unknown as Mark[], [ff.assume, ...steps.flatMap((s) => s.moves)])
  // Only what the assumption breaks: never light up a mistake already on the board.
  const before = findProblems(p, closed.m as unknown as Mark[])
  const found = findProblems(p, after)
  const fresh = (key: 'cells' | 'dots' | 'loop') => found[key].filter((x) => !before[key].includes(x))
  const pr = { cells: fresh('cells'), dots: fresh('dots'), loop: fresh('loop') }
  const last = ff.steps[ff.steps.length - 1]
  const g = closed.g
  const broken =
    pr.cells.length || pr.dots.length || pr.loop.length
      ? {
          cells: pr.cells,
          dots: pr.dots,
          edges: pr.loop,
          reason: pr.loop.length ? BROKEN_REASONS.loop : pr.dots.length ? BROKEN_REASONS.dots : BROKEN_REASONS.cells,
        }
      : {
          cells: last?.cells ?? [],
          dots: [],
          edges: [],
          reason: 'A rule would need a mark that is already the other way.',
        }
  const move: Placement = { edge: ff.assume.edge, mark: ff.assume.mark === 1 ? 2 : 1 }
  const chainEdges = steps.flatMap((s) => s.moves)
  const focus = boxOf(g, { cells: [...broken.cells, ...steps.flatMap((s) => s.cells)], dots: broken.dots }, [move, ...chainEdges])
  return { kind: 'fifty', prep: trivial, assume: ff.assume, steps, broken, moves: [move], focus }
}

/** Everything a hint places, in order: plain crosses first, then its own marks. */
export const hintMoves = (h: Hint): Placement[] => [...h.prep, ...h.moves]
