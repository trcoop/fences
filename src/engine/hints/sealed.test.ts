import { describe, expect, it } from 'vitest'
import { solutionOf } from '../aids'
import { cellEdges, dotEdges, edgeCount, edgeIndex } from '../board'
import { contextFor } from '../context'
import type { Mark, Puzzle } from '../puzzle'
import { PUZZLES } from '../puzzles'
import { rng } from '../random'
import { hintFor, hintMoves } from './hint'
import { sealedEdges } from './sealed'

const blank = (p: Puzzle): Mark[] => new Array<Mark>(edgeCount(p.width, p.height)).fill(0)
const open = (w: number, h: number, clues: Record<number, number> = {}): Puzzle => ({
  id: 's', width: w, height: h, clues: Array.from({ length: w * h }, (_, i) => clues[i] ?? null),
})
const sealed = (p: Puzzle, m: Mark[]) => sealedEdges(contextFor(p, m)).map((s) => s.edge).sort((a, b) => a - b)

/** 4x1 board cut between x=1 and x=2, leaving one bridge along the top. */
function split(p: Puzzle): Mark[] {
  const m = blank(p)
  m[edgeIndex(4, 1, 'h', 1, 1)] = 2
  return m
}
const right = (w = 4) => [2, 3].flatMap((x) => cellEdges(w, 1, x, 0))

describe('sealedEdges', () => {
  const bridge = edgeIndex(4, 1, 'h', 1, 0)

  it('seals a bridge: no loop can go along it', () => {
    const p = open(4, 1)
    expect(sealed(p, split(p))).toEqual([bridge])
  })

  it('seals a part with no lines and no number needing it, once lines are elsewhere', () => {
    const p = open(4, 1)
    const m = split(p)
    m[0] = 1
    const dead = [...new Set([bridge, ...right().filter((e) => m[e] === 0)])].sort((a, b) => a - b)
    expect(sealed(p, m)).toEqual(dead)
  })

  it('leaves a part that a number still needs', () => {
    const p = open(4, 1, { 3: 1 })
    const m = split(p)
    m[0] = 1
    expect(sealed(p, m)).toEqual([bridge])
  })

  it('never seals an edge of the solution on a correct partial board', () => {
    const rnd = rng(1)
    for (const p of PUZZLES.filter((q) => q.width <= 10)) {
      const sol = solutionOf(p)!
      for (let i = 0; i < 20; i++) {
        const share = rnd()
        const m = sol.map((v) => (rnd() < share ? v : 0)) as Mark[]
        for (const e of sealed(p, m)) expect(sol[e]).toBe(2)
      }
    }
  })
})

describe('hints and sealed areas', () => {
  it('never place a mark on a dead end the player left unmarked', () => {
    const p = PUZZLES.find((q) => q.difficulty === 'beginner' && q.width === 7)!
    const sol = solutionOf(p)!
    const m = blank(p)
    for (let i = 0; i < 2000; i++) {
      const off = new Set(sealed(p, m))
      const h = hintFor(p, m, sol)
      if (!h) break
      for (const mv of hintMoves(h)) {
        expect(off.has(mv.edge)).toBe(false)
        m[mv.edge] = mv.mark
      }
    }
    // Still solvable by hints alone.
    for (let y = 0; y <= p.height; y++)
      for (let x = 0; x <= p.width; x++) {
        const lines = dotEdges(p.width, p.height, x, y).filter((e) => m[e] === 1).length
        expect(lines === 0 || lines === 2).toBe(true)
      }
    expect(m.map((v) => v === 1)).toEqual(sol.map((v) => v === 1))
  })
})
