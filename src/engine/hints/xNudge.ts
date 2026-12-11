import { findMistakes } from '../aids'
import { contextFor } from '../context'
import { findProblems } from '../problems'
import type { Mark, Puzzle } from '../puzzle'
import { RULES, type Ctx, type Rule } from '../rules/index'

/** One x to place, the rule that gives it, and where that rule looks. */
export interface NudgeStep {
  edge: number
  ruleId: string
  /** A few plain words on why, for the tip line. */
  why: string
  cells: number[]
  dots: number[]
}

/**
 * What the one-time x tip shows on a real board: a short chain of x's that ends
 * in a forced line, a spot to look at again when the marks don't add up, or the
 * plain tip when neither can be found.
 */
export type XNudge =
  | { kind: 'chain'; steps: NudgeStep[]; finalLine: NudgeStep }
  | { kind: 'mistake'; cells: number[]; dots: number[] }
  | { kind: 'generic' }

/** The most x's in a chain. */
export const MAX_XS = 3
/** Chains tried at each length, so a big board stays quick. */
const MAX_FRONTIER = 300

const SHORT: Record<string, (clue: number) => string> = {
  'cell-done': (n) => (n === 0 ? 'A 0 has no lines around it.' : `This ${n} has all its lines.`),
  'cell-fill': (n) => `This ${n} needs every open side.`,
  'dot-full': () => 'This dot already has two lines.',
  'dot-dead-end': () => 'A line here would be a dead end.',
  'dot-continue': () => 'Now the line has only one way on.',
}

const step = (ctx: Ctx, rule: Rule, at: number, edge: number): NudgeStep => {
  const cell = rule.scope === 'cell'
  return {
    edge,
    ruleId: rule.id,
    why: SHORT[rule.id]?.(cell ? ctx.clue[at] : 0) ?? `${rule.name}.`,
    cells: cell ? [at] : [],
    dots: cell ? [] : [at],
  }
}

/** Where the board around an edge changes when it gets a mark: its two dots and the cells touching them. */
function around(ctx: Ctx, edge: number) {
  const g = ctx.g
  const dots = [g.edgeDots[2 * edge], g.edgeDots[2 * edge + 1]]
  const cells = new Set<number>()
  for (const d of dots) for (let k = 0; k < 4; k++) if (g.dotCells[d * 4 + k] >= 0) cells.add(g.dotCells[d * 4 + k])
  return { dots, cells: [...cells] }
}

const everywhere = (ctx: Ctx) => ({
  dots: Array.from({ length: ctx.g.dots }, (_, i) => i),
  cells: Array.from({ length: ctx.g.cells }, (_, i) => i),
})

type Spots = { dots: number[]; cells: number[] }

/** Every new mark of one kind the rules give at these spots, easiest rule first. */
function deduce(ctx: Ctx, rules: Rule[], spots: Spots, mark: Mark, ok: (e: number, m: Mark) => boolean): NudgeStep[] {
  const out: NudgeStep[] = []
  const seen = new Set<number>()
  for (const rule of rules)
    for (const at of rule.scope === 'cell' ? spots.cells : spots.dots) {
      const d = rule.find(ctx, at)
      if (!d || d.conflict) continue
      for (const p of d.edges)
        if (p.mark === mark && ctx.m[p.edge] === 0 && !seen.has(p.edge) && ok(p.edge, mark)) {
          seen.add(p.edge)
          out.push(step(ctx, rule, at, p.edge))
        }
    }
  return out
}

/** A spot to look at again, never the wrong mark itself: a clue next to it if there is one, else one of its dots. */
export function nudgeMistake(p: Puzzle, marks: Mark[], solution: Mark[] | null): { cells: number[]; dots: number[] } | null {
  const pr = findProblems(p, marks)
  if (pr.cells.length) return { cells: [pr.cells[0]], dots: [] }
  if (pr.dots.length) return { cells: [], dots: [pr.dots[0]] }
  const g = contextFor(p, marks).g
  const wrong = pr.loop[0] ?? (solution ? findMistakes(marks, solution)[0] : undefined)
  if (wrong === undefined) return null
  const clued = [g.edgeCells[2 * wrong], g.edgeCells[2 * wrong + 1]].find((c) => c >= 0 && p.clues[c] != null)
  return clued !== undefined ? { cells: [clued], dots: [] } : { cells: [], dots: [g.edgeDots[2 * wrong]] }
}

/**
 * The shortest chain (up to MAX_XS) of x's, each one a rule's deduction once the
 * ones before are placed, after which a rule forces a line it didn't before.
 * Only rules up to `level`; with `solution`, only marks agreeing with it.
 */
export function findXNudge(p: Puzzle, marks: Mark[], solution: Mark[] | null, level = 4): XNudge {
  const mistake = nudgeMistake(p, marks, solution)
  if (mistake) return { kind: 'mistake', ...mistake }
  const rules = RULES.filter((r) => r.scope !== 'board' && r.level <= level)
  const ok = (e: number, m: Mark) => !solution || solution[e] === m
  const base = contextFor(p, marks)

  let frontier: NudgeStep[][] = deduce(base, rules, everywhere(base), 2, ok).map((s) => [s])
  for (let len = 1; len <= MAX_XS && frontier.length; len++) {
    const next: NudgeStep[][] = []
    for (const chain of frontier) {
      const m = marks.slice()
      for (const s of chain) m[s.edge] = 2
      const ctx = contextFor(p, m)
      const spots = around(ctx, chain[len - 1].edge)
      const before = new Set(deduce(base, rules, spots, 1, ok).map((s) => s.edge))
      const line = deduce(ctx, rules, spots, 1, ok).find((s) => !before.has(s.edge))
      if (line) return { kind: 'chain', steps: chain, finalLine: line }
      if (len < MAX_XS && next.length < MAX_FRONTIER)
        for (const s of deduce(ctx, rules, spots, 2, ok)) next.push([...chain, s])
    }
    frontier = next.slice(0, MAX_FRONTIER)
  }
  return { kind: 'generic' }
}

/** Where the player is in a nudge's chain: the x to place, the line to draw, or done. */
export type NudgeAt = { phase: 'x'; index: number; step: NudgeStep } | { phase: 'line'; step: NudgeStep } | { phase: 'done' }

export function nudgeAt(n: Extract<XNudge, { kind: 'chain' }>, marks: Mark[]): NudgeAt {
  const index = n.steps.findIndex((s) => marks[s.edge] !== 2)
  if (index >= 0) return { phase: 'x', index, step: n.steps[index] }
  return marks[n.finalLine.edge] === 1 ? { phase: 'done' } : { phase: 'line', step: n.finalLine }
}

/**
 * The nudge after the player's latest tap. A chain is kept while it still holds,
 * so its count stays steady; the line on the way to the x being asked for (the
 * first of two taps) is never counted against it. Otherwise it starts again.
 */
export function followNudge(p: Puzzle, marks: Mark[], n: XNudge, solution: Mark[] | null, level = 4): XNudge {
  if (n.kind !== 'chain') return findXNudge(p, marks, solution, level)
  const at = nudgeAt(n, marks)
  const eff = marks.slice()
  if (at.phase === 'x' && eff[at.step.edge] === 1) eff[at.step.edge] = 0
  const holds =
    !nudgeMistake(p, eff, solution) &&
    n.steps.every((s) => eff[s.edge] !== 1) &&
    eff[n.finalLine.edge] !== 2
  return holds ? n : findXNudge(p, eff, solution, level)
}
