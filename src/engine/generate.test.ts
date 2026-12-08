import { describe, expect, it } from 'vitest'
import { allowance, DIFFICULTIES } from './difficulty'
import { generate, GenerateError } from './generate'
import { grade } from './grade'
import { countSolutions, solve } from './solve'
import { solveWith } from './solver'
import { rng } from './random'
import { randomRegion, regionClues } from './loop'

describe('generate', () => {
  it('is deterministic for a seed', () => {
    const a = generate({ width: 8, height: 8, difficulty: 'medium', seed: 7 })
    const b = generate({ width: 8, height: 8, difficulty: 'medium', seed: 7 })
    expect(a).toEqual(b)
  })

  for (const d of DIFFICULTIES)
    it(`makes a unique ${d} puzzle graded ${d}`, () => {
      const p = generate({ width: 7, height: 6, difficulty: d, seed: 3 })
      expect(p.width).toBe(7)
      expect(p.height).toBe(6)
      expect(grade(p)?.difficulty).toBe(d)
      expect(countSolutions(p, 2)).toBe(1)
    })

  it('rejects sizes out of range', () => {
    for (const [w, h] of [[4, 10], [10, 51], [0, 0], [5.5, 6], [NaN, 8]])
      expect(() => generate({ width: w, height: h, difficulty: 'beginner', seed: 1 })).toThrow(GenerateError)
  })

  it('reports progress', () => {
    const seen: number[] = []
    generate({ width: 6, height: 6, difficulty: 'beginner', seed: 2, onProgress: (p) => seen.push(p.fraction) })
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.at(-1)).toBe(1)
  })
})

describe('rule solver agrees with search', () => {
  it('only solves puzzles with one solution, and finds that solution', () => {
    const r = rng(11)
    let solved = 0
    for (let i = 0; i < 60; i++) {
      const w = 4 + Math.floor(r() * 3), h = 4 + Math.floor(r() * 3)
      const clues = regionClues(w, h, randomRegion(w, h, r)).map((c) => (r() < 0.5 ? null : c))
      const p = { id: 't', width: w, height: h, clues }
      const res = solveWith(p, allowance('expert', w * h))
      if (!res.solved) continue
      solved++
      expect(countSolutions(p, 2)).toBe(1)
      expect([...res.marks].map((m) => (m === 1 ? 1 : 0))).toEqual(solve(p)!.map((m) => (m === 1 ? 1 : 0)))
    }
    expect(solved).toBeGreaterThan(5)
  })
})
