import { describe, expect, it } from 'vitest'
import { solutionOf } from '../aids'
import { edgeCount } from '../board'
import type { Mark, Puzzle } from '../puzzle'
import { PUZZLES } from '../puzzles'
import { isSolved } from '../rules'
import { ruleById } from '../rules/index'
import { hintFor, hintMoves } from './hint'
import { leadsWithCross, preferCrossHint, type Candidate } from './preferCross'
import type { RuleHint } from './types'

const hint = (ruleId: string, ...marks: Mark[]): RuleHint => ({
  kind: 'rule',
  ruleId,
  prep: [],
  moves: marks.map((mark, edge) => ({ edge, mark })),
  show: { cells: [], dots: [], edges: [] },
  focus: { x0: 0, y0: 0, x1: 1, y1: 1 },
})
const cand = (h: RuleHint, level: number, more: Partial<Candidate> = {}): Candidate => ({ hint: h, level, trivial: false, unlocks: false, ...more })

describe('preferCrossHint', () => {
  const normal = cand(hint('cell-fill', 1, 1), 1)

  it('prefers an x hint among equals, one that forces a line first', () => {
    const x = hint('closed-corner', 2, 2)
    const unlocking = hint('line-into-one', 2)
    expect(preferCrossHint(normal, [cand(x, 1)])).toBe(x)
    expect(preferCrossHint(normal, [cand(x, 1), cand(unlocking, 1, { unlocks: true })])).toBe(unlocking)
  })

  it('takes plain crosses (a finished 0) only when they force a line', () => {
    const zero = hint('cell-done', 2, 2, 2, 2)
    expect(preferCrossHint(normal, [cand(zero, 0, { trivial: true, unlocks: true })])).toBe(zero)
    expect(preferCrossHint(normal, [cand(zero, 0, { trivial: true })])).toBe(normal.hint)
  })

  it('keeps the normal choice when no x hint exists or it would be harder', () => {
    expect(preferCrossHint(normal, [])).toBe(normal.hint)
    expect(preferCrossHint(normal, [cand(hint('dot-continue', 1), 0, { unlocks: true })])).toBe(normal.hint)
    expect(preferCrossHint(normal, [cand(hint('even-ends', 2), 2, { unlocks: true })])).toBe(normal.hint)
  })

  it('keeps a normal choice that is already x-first', () => {
    const x = cand(hint('closed-corner', 2), 1)
    expect(preferCrossHint(x, [cand(hint('line-into-one', 2), 1, { unlocks: true })])).toBe(x.hint)
  })
})

describe("hintFor with prefer: 'cross'", () => {
  const beginner = PUZZLES.filter((q) => q.difficulty === 'beginner')
  const empty = (p: Puzzle): Mark[] => new Array<Mark>(edgeCount(p.width, p.height)).fill(0)

  it('leans toward an x no harder than the usual hint, and otherwise gives the usual one', () => {
    let leaned = 0
    for (const p of beginner) {
      const sol = solutionOf(p)!
      const marks = empty(p)
      for (let i = 0; i < 400 && !isSolved(p, marks); i++) {
        const usual = hintFor(p, marks, sol)!
        const auto = hintFor(p, marks, sol, true, 'cross')!
        if (auto !== usual && JSON.stringify(auto.moves) !== JSON.stringify(usual.moves)) {
          leaned++
          expect(auto.kind === 'rule' && leadsWithCross(auto)).toBe(true)
          if (usual.kind === 'rule' && auto.kind === 'rule') expect(ruleById(auto.ruleId)!.level).toBeLessThanOrEqual(ruleById(usual.ruleId)!.level)
        }
        for (const m of hintMoves(usual)) marks[m.edge] = m.mark
      }
    }
    expect(leaned).toBeGreaterThan(0)
  }, 30_000)

  it('crosses off a finished 0 first when that alone forces a line', () => {
    const p = beginner.find((q) => q.width === 10)!
    const sol = solutionOf(p)!
    expect(hintFor(p, empty(p), sol)).toMatchObject({ ruleId: 'cell-fill' })
    expect(hintFor(p, empty(p), sol, true, 'cross')).toMatchObject({ ruleId: 'cell-done', prep: [] })
  })

  it('following auto hints solves every Beginner puzzle', () => {
    for (const p of beginner) {
      const sol = solutionOf(p)!
      const marks = empty(p)
      for (let i = 0; i < 2000 && !isSolved(p, marks); i++) {
        const h = hintFor(p, marks, sol, true, 'cross')
        if (!h) break
        for (const m of hintMoves(h)) marks[m.edge] = m.mark
      }
      expect(isSolved(p, marks)).toBe(true)
    }
  }, 30_000)

  it('mistakes are handled as before: never named, only moves agreeing with the solution', () => {
    const p = beginner.find((q) => q.width === 7)!
    const sol = solutionOf(p)!
    for (let bad = 0; bad < sol.length; bad += 5) {
      const marks = empty(p)
      marks[bad] = sol[bad] === 1 ? 2 : 1
      const h = hintFor(p, marks, sol, true, 'cross')
      for (const m of h ? hintMoves(h) : []) {
        expect(m.mark).toBe(sol[m.edge])
        expect(m.edge).not.toBe(bad)
      }
    }
    const flipped = sol.map((m) => (m === 1 ? 2 : 1)) as Mark[]
    expect(hintFor(p, flipped, sol, true, 'cross')).toBeNull()
  })
})
