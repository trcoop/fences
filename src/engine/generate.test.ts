import { describe, expect, it } from 'vitest'
import { allowance, DIFFICULTIES } from './difficulty'
import { generate, GenerateError } from './generate'
import { grade } from './grade'
import { openings } from './openings'
import { countSolutions, solve } from './solve'
import { solveWith } from './solver'
import { rng } from './random'
import { randomRegion, regionClues } from './loop'
import { mostInWindow, untouchedCluster, ZERO_CLUSTER_LIMIT } from './emptiness'
import type { Puzzle } from './puzzle'

/** Checks a puzzle keeps the empty-area limit: no group of 0s over 3 with every clue given, so the loop runs through every part of the board. */
export function expectNoLargeGaps(p: Puzzle) {
  const { width: w, height: h } = p
  const r = solveWith(p, allowance('expert', w * h))
  expect(r.solved).toBe(true)
  expect(untouchedCluster(w, h, r.marks)).toBeLessThanOrEqual(ZERO_CLUSTER_LIMIT)
}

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
      expectNoLargeGaps(p)
    })

  for (const [d, n, seed] of [['beginner', 15, 9], ['medium', 20, 10], ['beginner', 25, 8], ['hard', 15, 7], ['expert', 15, 5], ['hard', 10, 4], ['easy', 7, 6], ['expert', 5, 2], ['easy', 20, 1], ['hard', 20, 2], ['beginner', 30, 3], ['medium', 12, 9]] as const)
    it(`keeps the empty-area limits: ${d} ${n}x${n}`, () => {
      expectNoLargeGaps(generate({ width: n, height: n, difficulty: d, seed }))
    })

  for (const [w, h] of [[5, 5], [6, 6], [7, 7], [10, 10]])
    it(`keeps a ${w}x${h} beginner board well numbered, with several places to start`, () => {
      for (let seed = 1; seed <= 5; seed++) {
        const p = generate({ width: w, height: h, difficulty: 'beginner', seed })
        expect(p.clues.filter((c) => c != null).length).toBeGreaterThanOrEqual(Math.ceil(w * h * 0.75))
        expect(openings(p)).toBeGreaterThanOrEqual(3)
      }
    })

  it('allows blank patches where the loop passes', () => {
    // Blanks are not limited: a hard board may leave a 3 × 3 with only a clue or two.
    const p = generate({ width: 20, height: 20, difficulty: 'hard', seed: 2 })
    expect(mostInWindow(20, 20, 3, (c) => p.clues[c] == null)).toBeGreaterThan(6)
    expectNoLargeGaps(p)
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
