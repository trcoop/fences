import { describe, expect, it } from 'vitest'
import { allowance, DIFFICULTIES } from './difficulty'
import { generate, GenerateError } from './generate'
import { grade } from './grade'
import { countSolutions, solve } from './solve'
import { solveWith } from './solver'
import { rng } from './random'
import { randomRegion, regionClues, regionMarks } from './loop'
import { CLUE_BLOB_LIMIT, clueBlob, loopGap, loopGapLimit } from './emptiness'
import type { Puzzle } from './puzzle'

/** Checks a generated puzzle has no large empty areas. */
export function expectNoLargeGaps(p: Puzzle) {
  const { width: w, height: h } = p
  const r = solveWith(p, allowance('expert', w * h))
  expect(r.solved).toBe(true)
  expect(loopGap(w, h, r.marks)).toBeLessThanOrEqual(loopGapLimit(w, h))
  expect(clueBlob(p)).toBeLessThanOrEqual(CLUE_BLOB_LIMIT)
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

  for (const [d, n, seed] of [['beginner', 15, 9], ['medium', 20, 10], ['beginner', 25, 8], ['hard', 15, 7], ['expert', 15, 5], ['hard', 10, 4], ['easy', 7, 6], ['expert', 5, 2]] as const)
    it(`leaves no large empty areas: ${d} ${n}x${n}`, () => {
      expectNoLargeGaps(generate({ width: n, height: n, difficulty: d, seed }))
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

describe('randomRegion', () => {
  it('leaves no large area the loop never touches, at any size', () => {
    const r = rng(5)
    for (const [w, h] of [[5, 5], [10, 10], [15, 8], [25, 25], [50, 50], [50, 12]])
      for (let i = 0; i < 6; i++) {
        const marks = regionMarks(w, h, randomRegion(w, h, r))
        expect(loopGap(w, h, marks), `${w}x${h} #${i}`).toBeLessThanOrEqual(loopGapLimit(w, h))
      }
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
