import { describe, expect, it } from 'vitest'
import { autoCrosses, findMistakes, linePieces, solutionOf } from './aids'
import { cellEdges, dotEdges, edgeCount, edgeIndex } from './board'
import type { Mark, Puzzle } from './puzzle'
import { PUZZLES } from './puzzles'
import { isSolved } from './rules'

const blank = (w: number, h: number) => new Array<Mark>(edgeCount(w, h)).fill(0)

describe('autoCrosses', () => {
  const p: Puzzle = { id: 't', width: 3, height: 3, clues: [null, null, null, null, 1, null, null, null, null] }
  it('crosses a finished clue', () => {
    const m = blank(3, 3)
    const top = edgeIndex(3, 3, 'h', 1, 1)
    m[top] = 1
    const out = autoCrosses(p, m, top)
    expect(out.sort()).toEqual(cellEdges(3, 3, 1, 1).filter((e) => e !== top).sort())
  })
  it('crosses a dot with two lines, skipping marked edges', () => {
    const m = blank(3, 3)
    const a = edgeIndex(3, 3, 'h', 0, 0), b = edgeIndex(3, 3, 'h', 1, 0)
    m[a] = 1
    m[b] = 1
    const down = edgeIndex(3, 3, 'v', 1, 0)
    expect(autoCrosses({ ...p, clues: new Array(9).fill(null) }, m, b)).toEqual([down])
    expect(dotEdges(3, 3, 1, 0)).toContain(down)
  })
  it('does nothing for an x or an unfinished clue', () => {
    const m = blank(3, 3)
    m[0] = 2
    expect(autoCrosses(p, m, 0)).toEqual([])
    const q = { ...p, clues: p.clues.map((c) => (c === 1 ? 3 : c)) }
    m[edgeIndex(3, 3, 'h', 1, 1)] = 1
    expect(autoCrosses(q, m, edgeIndex(3, 3, 'h', 1, 1))).toEqual([])
  })
})

describe('linePieces', () => {
  it('groups connected lines', () => {
    const m = blank(3, 3)
    m[edgeIndex(3, 3, 'h', 0, 0)] = 1
    m[edgeIndex(3, 3, 'h', 1, 0)] = 1
    m[edgeIndex(3, 3, 'h', 0, 3)] = 1
    m[edgeIndex(3, 3, 'h', 2, 3)] = 2
    expect(linePieces(3, 3, m)).toEqual([[0, 1], [edgeIndex(3, 3, 'h', 0, 3)]])
  })
})

describe('mistakes', () => {
  it('finds the unique solution of every built-in puzzle up to 20x20', () => {
    for (const p of PUZZLES.filter((q) => q.width <= 20)) {
      const s = solutionOf(p)
      expect(s && isSolved(p, s)).toBe(true)
    }
  })
  it('reports only marks that disagree with the solution', () => {
    const sol: Mark[] = [1, 2, 1, 2]
    expect(findMistakes([0, 0, 0, 0], sol)).toEqual([])
    expect(findMistakes([1, 1, 2, 0], sol)).toEqual([1, 2])
  })
  it('gives no solution for a puzzle with several', () => {
    expect(solutionOf({ id: 'x', width: 2, height: 2, clues: [null, null, null, null] })).toBeNull()
  })
})
