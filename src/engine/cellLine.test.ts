import { describe, expect, it } from 'vitest'
import { cellsAlong } from './cellLine'

// Board points: one unit is one cell; cell (x, y) is index y * w + x.
describe('cellsAlong', () => {
  it('is the one cell when both points share it', () => {
    expect(cellsAlong(4, 3, { x: 1.2, y: 1.2 }, { x: 1.8, y: 1.7 })).toEqual([5])
  })

  it('walks a row in order without skipping cells, however far the jump', () => {
    expect(cellsAlong(5, 1, { x: 0.5, y: 0.5 }, { x: 4.5, y: 0.5 })).toEqual([0, 1, 2, 3, 4])
    expect(cellsAlong(5, 1, { x: 4.5, y: 0.5 }, { x: 0.2, y: 0.5 })).toEqual([4, 3, 2, 1, 0])
  })

  it('walks a column', () => {
    expect(cellsAlong(2, 4, { x: 1.5, y: 0.1 }, { x: 1.5, y: 3.9 })).toEqual([1, 3, 5, 7])
  })

  it('covers every cell a diagonal passes through, each touching the last', () => {
    const w = 6
    const cells = cellsAlong(w, 6, { x: 0.3, y: 0.6 }, { x: 5.7, y: 5.2 })
    expect(cells[0]).toBe(0)
    expect(cells.at(-1)).toBe(35)
    for (let i = 1; i < cells.length; i++) {
      const [a, b] = [cells[i - 1], cells[i]]
      expect(Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w))).toBe(1)
    }
    expect(new Set(cells).size).toBe(cells.length)
  })

  it('leaves out the parts of the line off the board', () => {
    expect(cellsAlong(3, 1, { x: -2, y: 0.5 }, { x: 4, y: 0.5 })).toEqual([0, 1, 2])
    expect(cellsAlong(3, 1, { x: -2, y: -1 }, { x: -1, y: -3 })).toEqual([])
  })
})
