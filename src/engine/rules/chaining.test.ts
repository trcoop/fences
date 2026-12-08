import { describe, expect, it } from 'vitest'
import { contextFor } from '../context'
import { randomRegion, regionClues, regionMarks } from '../loop'
import type { Mark } from '../puzzle'
import { rng } from '../random'
import { ex, parseMarks, type RuleExample } from '../hints/examples'
import { countSolutions } from '../solve'
import { chaining } from './chaining'

const find = ({ puzzle, marks }: RuleExample) => chaining.find(contextFor(puzzle, marks), -1)
const moves = (b: RuleExample, s: string) => parseMarks(b.puzzle.width, b.puzzle.height, s)

describe('chaining', () => {
  it('carries a line corner along diagonal 2s', () => {
    const b = ex(['....', '.2..', '..2.', '....'], 'h 0,1=l v 1,0=x v 3,3=x', null)
    const d = find(b)!
    expect(d.edges).toEqual(moves(b, 'h 3,3=l'))
    expect(d.chain).toMatchObject({ dots: [6, 12, 18], startOdd: true, endOdd: true })
    expect(d.cells).toEqual([5, 10])
    expect(countSolutions(b.puzzle, 1)).toBe(1)
  })

  it('leaves a step through fewer than two numbers alone', () => {
    expect(find(ex(['....', '.2..', '....', '....'], 'h 0,1=l v 1,0=x v 2,2=x', null))).toBeNull()
  })

  it('works between two diagonal 3s with 2s between', () => {
    const b = ex(['.....', '.3...', '..2..', '...3.', '.....'], '', null)
    const d = find(b)!
    expect(d.edges).toEqual(moves(b, 'h 1,1=l v 1,1=l'))
    expect(d.chain?.threes).toBe(true)
    expect(d.cells).toHaveLength(3)
  })
})

describe('chaining on bigger random boards', () => {
  it('never contradicts the real solution', () => {
    const r = rng(11)
    let fired = 0
    for (let i = 0; i < 4000; i++) {
      const w = 5 + Math.floor(r() * 4), h = 5 + Math.floor(r() * 4)
      const inside = randomRegion(w, h, r)
      const sol = regionMarks(w, h, inside)
      const keep = r(), reveal = r() * 0.6
      const clues = regionClues(w, h, inside).map((c) => (r() < keep ? c : null))
      const marks = Array.from(sol, (m) => (r() < reveal ? m : 0)) as Mark[]
      const d = chaining.find(contextFor({ id: 's', width: w, height: h, clues }, marks), -1)
      if (!d) continue
      fired++
      expect(d.conflict).toBeFalsy()
      for (const { edge, mark } of d.edges) expect(mark).toBe(sol[edge])
    }
    expect(fired).toBeGreaterThan(500)
  })
})
