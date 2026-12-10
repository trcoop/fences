import { describe, expect, it } from 'vitest'
import { clearShading, restoreShading, shadingOf } from './shadeClear'
import { cancelStroke, extendStroke, startStroke } from './shadeStroke'
import type { Shade } from './shading'

const s = (...v: Shade[]) => shadingOf(v)

describe('press-and-drag shading', () => {
  it('a press alone is a tap: the cell moves to its next shade', () => {
    expect(startStroke(s(0, 0), 0)!.shading.shades).toEqual([1, 0])
    expect(startStroke(s(1, 0), 0)!.shading.shades).toEqual([2, 0])
    expect(startStroke(s(2, 0), 0)!.shading.shades).toEqual([0, 0])
  })

  it('cells dragged over take the shade the pressed cell went to', () => {
    for (const [first, shade] of [[0, 1], [1, 2], [2, 0]] as const) {
      const start = startStroke(s(first, 0, 1, 2), 0)!
      expect(start.stroke.shade).toBe(shade)
      expect(extendStroke(start.shading, start.stroke, [1, 2, 3]).shades).toEqual([shade, shade, shade, shade])
    }
  })

  it('a cell crossed twice keeps the shade', () => {
    const start = startStroke(s(0, 0, 0), 1)!
    const a = extendStroke(start.shading, start.stroke, [2])
    expect(extendStroke(a, start.stroke, [1, 2, 1]).shades).toEqual([0, 1, 1])
  })

  it('cancelling puts everything back, Bring back included', () => {
    const cleared = clearShading(s(1, 2, 0))
    const start = startStroke(cleared, 2)!
    const moved = extendStroke(start.shading, start.stroke, [0, 1])
    expect(moved.cleared).toBeNull()
    const back = cancelStroke(start.stroke)
    expect(back).toBe(cleared)
    expect(restoreShading(back).shades).toEqual([1, 2, 0])
  })

  it('a stroke that changes something ends Bring back, like a tap', () => {
    const start = startStroke(clearShading(s(1, 2)), 0)!
    expect(start.shading.cleared).toBeNull()
  })

  it('ignores a press off the board', () => {
    expect(startStroke(s(0, 0), 5)).toBeNull()
    expect(startStroke(s(0, 0), -1)).toBeNull()
  })
})
