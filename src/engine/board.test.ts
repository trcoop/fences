import { describe, expect, it } from 'vitest'
import { cellEdges, dotEdges, edgeCount, edgeEnds, edgeIndex } from './board'

describe('board geometry', () => {
  it('counts edges', () => {
    expect(edgeCount(1, 1)).toBe(4)
    expect(edgeCount(2, 3)).toBe(2 * 4 + 3 * 3)
  })

  it('indexes every edge uniquely', () => {
    const w = 3, h = 2
    const seen = new Set<number>()
    for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) seen.add(edgeIndex(w, h, 'h', x, y))
    for (let y = 0; y < h; y++) for (let x = 0; x <= w; x++) seen.add(edgeIndex(w, h, 'v', x, y))
    expect(seen.size).toBe(edgeCount(w, h))
    expect(Math.max(...seen)).toBe(edgeCount(w, h) - 1)
  })

  it('gives four edges per cell, shared with neighbours', () => {
    const a = cellEdges(3, 3, 0, 0)
    const b = cellEdges(3, 3, 1, 0)
    expect(a).toHaveLength(4)
    expect(a.filter((e) => b.includes(e))).toEqual([edgeIndex(3, 3, 'v', 1, 0)])
  })

  it('gives 2 edges at a corner dot, 3 on a side, 4 inside', () => {
    expect(dotEdges(3, 3, 0, 0)).toHaveLength(2)
    expect(dotEdges(3, 3, 1, 0)).toHaveLength(3)
    expect(dotEdges(3, 3, 1, 1)).toHaveLength(4)
    expect(dotEdges(3, 3, 3, 3)).toHaveLength(2)
  })

  it('reports edge end dots', () => {
    expect(edgeEnds(3, 3, edgeIndex(3, 3, 'h', 1, 2))).toEqual([[1, 2], [2, 2]])
    expect(edgeEnds(3, 3, edgeIndex(3, 3, 'v', 3, 1))).toEqual([[3, 1], [3, 2]])
  })
})
