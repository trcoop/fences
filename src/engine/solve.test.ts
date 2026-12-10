import { describe, expect, it } from 'vitest'
import { edgeCount } from './board'
import type { Mark, Puzzle } from './puzzle'
import { DIFFICULTIES, minChains } from './difficulty'
import { difficultyOf } from './grade'
import { allowance } from './difficulty'
import { solveWith } from './solver'
import { BARE_LIMIT, bareWindow, untouchedCluster, ZERO_CLUSTER_LIMIT } from './emptiness'
import { PUZZLES } from './puzzles'
import { isSolved } from './rules'
import { countSolutions, solve } from './solve'

describe('countSolutions', () => {
  it('finds the one solution of a tiny puzzle', () => {
    const p: Puzzle = { id: 't', width: 2, height: 1, clues: [3, 3] }
    expect(countSolutions(p, 2)).toBe(1)
    const s = solve(p)
    expect(s && isSolved(p, s)).toBe(true)
  })

  it('reports several solutions for an empty board', () => {
    expect(countSolutions({ id: 'e', width: 2, height: 2, clues: [null, null, null, null] }, 2)).toBe(2)
  })

  it('reports no solution for a contradiction', () => {
    expect(countSolutions({ id: 'c', width: 2, height: 1, clues: [4, 4] }, 2)).toBe(0)
  })
})

describe('built-in puzzles', () => {
  it('cover every level, with large boards', () => {
    expect(new Set(PUZZLES.map((p) => p.difficulty))).toEqual(new Set(DIFFICULTIES))
    expect(Math.max(...PUZZLES.map((p) => p.width))).toBe(50)
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
  })

  // The rule solver only finishes puzzles with one solution, so this also proves uniqueness.
  for (const p of PUZZLES) {
    it(`${p.id} grades at its level, with no large empty areas`, () => {
      const { width: w, height: h } = p
      expect(p.clues).toHaveLength(w * h)
      const r = solveWith(p, allowance('expert', w * h))
      expect(r.solved).toBe(true)
      expect(difficultyOf(r, w * h)).toBe(p.difficulty)
      if (p.difficulty === 'hard') expect(r.chains).toBeGreaterThanOrEqual(minChains(w * h))
      expect(untouchedCluster(w, h, r.marks)).toBeLessThanOrEqual(ZERO_CLUSTER_LIMIT)
      expect(bareWindow(p)).toBeLessThanOrEqual(BARE_LIMIT)
    })
  }
})

describe('countSolutions agrees with brute force', () => {
  function brute(p: Puzzle): number {
    const n = edgeCount(p.width, p.height)
    let count = 0
    for (let bits = 0; bits < 1 << n; bits++) {
      const m = Array.from({ length: n }, (_, i) => ((bits >> i) & 1 ? 1 : 0)) as Mark[]
      if (isSolved(p, m)) count++
    }
    return count
  }

  it('on random small puzzles', { timeout: 30_000 }, () => {
    let seed = 7
    const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
    for (let t = 0; t < 40; t++) {
      const w = 3, h = 2
      const clues = Array.from({ length: w * h }, () => (rand() < 0.5 ? null : Math.floor(rand() * 4)))
      const p: Puzzle = { id: 'r', width: w, height: h, clues }
      expect(countSolutions(p, 1000)).toBe(brute(p))
    }
  })
})
