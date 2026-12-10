import { describe, expect, it } from 'vitest'
import { clearShading, paintShading, restoreShading, shadingOf, type Shading } from './shadeClear'
import type { Shade } from './shading'

const s = (...v: Shade[]): Shading => shadingOf(v)

describe('clearing all shading', () => {
  it('clears every cell and remembers what was there', () => {
    const before = s(1, 0, 2, 1)
    const after = clearShading(before)
    expect(after.shades).toEqual([0, 0, 0, 0])
    expect(after.cleared).toEqual([1, 0, 2, 1])
  })

  it('brings the cleared shading back in one step', () => {
    const back = restoreShading(clearShading(s(1, 0, 2, 1)))
    expect(back.shades).toEqual([1, 0, 2, 1])
    expect(back.cleared).toBeNull()
  })

  it('does nothing when nothing is shaded', () => {
    const empty = s(0, 0, 0)
    expect(clearShading(empty)).toBe(empty)
    expect(restoreShading(empty)).toBe(empty)
  })

  it('forgets the cleared shading once a cell is painted', () => {
    const painted = paintShading(clearShading(s(1, 2)), 0)
    expect(painted.shades).toEqual([1, 0])
    expect(painted.cleared).toBeNull()
    expect(restoreShading(painted)).toBe(painted)
  })

  it('ignores a paint off the board', () => {
    const st = clearShading(s(1, 2))
    expect(paintShading(st, 9)).toBe(st)
  })
})
