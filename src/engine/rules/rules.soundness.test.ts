import { describe, expect, it } from 'vitest'
import { contextFor } from '../context'
import { getGrid } from '../grid'
import { randomRegion, regionClues } from '../loop'
import type { Mark, Puzzle } from '../puzzle'
import { rng } from '../random'
import { isSolved } from '../rules'
import { RULES } from './index'

/** A random loop as marks: 1 on its border, 2 elsewhere. */
function randomSolution(w: number, h: number, r: () => number) {
  const inside = randomRegion(w, h, r)
  const g = getGrid(w, h)
  const sol = new Array<Mark>(g.edges)
  for (let e = 0; e < g.edges; e++) {
    const [a, b] = [g.edgeCells[2 * e], g.edgeCells[2 * e + 1]]
    sol[e] = ((a >= 0 && inside[a] === 1) !== (b >= 0 && inside[b] === 1) ? 1 : 2) as Mark
  }
  return { sol, clues: regionClues(w, h, inside) }
}

describe('every rule is sound', () => {
  // A sound rule never contradicts a real solution that agrees with the board.
  const r = rng(7)
  const cases: { p: Puzzle; sol: Mark[]; marks: Mark[] }[] = []
  for (let i = 0; i < 300; i++) {
    const w = 3 + Math.floor(r() * 4), h = 3 + Math.floor(r() * 4)
    const { sol, clues } = randomSolution(w, h, r)
    const keep = r()
    const reveal = r() * 0.8
    const p: Puzzle = { id: 's', width: w, height: h, clues: clues.map((c) => (r() < keep ? c : null)) }
    cases.push({ p, sol, marks: sol.map((m) => (r() < reveal ? m : 0)) as Mark[] })
  }

  it('random loops are valid solutions', () => {
    for (const { p, sol } of cases) expect(isSolved({ ...p, clues: p.clues.map(() => null) }, sol)).toBe(true)
  })

  it('even-ends never decides more than inside-outside, so the solver can skip it', () => {
    const [even, sides] = ['even-ends', 'inside-outside'].map((id) => RULES.find((x) => x.id === id)!)
    for (const { p, marks } of cases) {
      const d = even.find(contextFor(p, marks), -1)
      if (d) expect(sides.find(contextFor(p, marks), -1)!.edges).toEqual(expect.arrayContaining(d.edges))
    }
  })

  for (const rule of RULES)
    it(rule.id, () => {
      let fired = 0
      for (const { p, sol, marks } of cases) {
        const ctx = contextFor(p, marks)
        const n = rule.scope === 'cell' ? ctx.g.cells : rule.scope === 'dot' ? ctx.g.dots : 1
        for (let at = 0; at < n; at++) {
          const d = rule.find(ctx, at)
          if (!d) continue
          fired++
          expect(d.conflict, `${rule.id} claims a conflict`).toBeFalsy()
          for (const { edge, mark } of d.edges) expect(mark, `${rule.id} at ${at}`).toBe(sol[edge])
        }
      }
      expect(fired, 'rule never fired in the sample').toBeGreaterThan(0)
    })
})
