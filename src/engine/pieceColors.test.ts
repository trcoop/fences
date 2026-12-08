import { describe, expect, it } from 'vitest'
import { edgeCount, edgeIndex } from './board'
import { pieceColors } from './pieceColors'
import type { Mark } from './puzzle'

const W = 30
const board = (...edges: [number, number][]) => {
  const marks = new Array<Mark>(edgeCount(W, W)).fill(0)
  for (const [x, y] of edges) marks[edgeIndex(W, W, 'h', x, y)] = 1
  return marks
}
const at = (colors: number[], x: number, y: number) => colors[edgeIndex(W, W, 'h', x, y)]

describe('pieceColors', () => {
  it('never gives nearby pieces the same colour, however many pieces exist', () => {
    // Pieces spaced two apart across the board: far more than there are colours.
    const spots: [number, number][] = []
    for (let y = 0; y <= W; y += 3) for (let x = 0; x < W; x += 3) spots.push([x, y])
    const colors = pieceColors(W, W, board(...spots), 6)
    for (const [x, y] of spots)
      for (const [a, b] of spots)
        if ((a !== x || b !== y) && Math.abs(a - x) <= 3 && Math.abs(b - y) <= 2) expect(at(colors, a, b)).not.toBe(at(colors, x, y))
  })

  it('keeps pieces six dots apart different while colours last', () => {
    const spots: [number, number][] = [[2, 10], [8, 10], [14, 10], [20, 10], [5, 14], [11, 14], [17, 14], [23, 14]]
    const colors = pieceColors(W, W, board(...spots), 8)
    for (const [x, y] of spots)
      for (const [a, b] of spots)
        if ((a !== x || b !== y) && Math.abs(a - x) <= 7 && Math.abs(b - y) <= 4) expect(at(colors, a, b)).not.toBe(at(colors, x, y))
  })

  it('is quick on a crowded 50 x 50 board', () => {
    const marks = new Array<Mark>(edgeCount(50, 50)).fill(0)
    for (let y = 0; y <= 50; y += 2) for (let x = 0; x < 50; x += 2) marks[edgeIndex(50, 50, 'h', x, y)] = 1
    const t = performance.now()
    pieceColors(50, 50, marks, 8)
    expect(performance.now() - t).toBeLessThan(150)
  })

  it('keeps a piece its colour when something unrelated is drawn', () => {
    const first = pieceColors(W, W, board([10, 10], [13, 10]), 6)
    const next = pieceColors(W, W, board([0, 0], [1, 0], [2, 0], [10, 10], [13, 10]), 6, first)
    expect(at(next, 10, 10)).toBe(at(first, 10, 10))
    expect(at(next, 13, 10)).toBe(at(first, 13, 10))
  })

  it('gives a joined piece the colour of its longer part', () => {
    const first = pieceColors(W, W, board([5, 5], [6, 5], [8, 5]), 6)
    const joined = pieceColors(W, W, board([5, 5], [6, 5], [7, 5], [8, 5]), 6, first)
    expect(at(joined, 8, 5)).toBe(at(first, 5, 5))
  })

  it('leaves edges without lines uncoloured', () => {
    expect(at(pieceColors(W, W, board([1, 1]), 6), 4, 4)).toBe(-1)
  })
})
