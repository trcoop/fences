import { describe, expect, it } from 'vitest'
import { cancelStroke, extendStroke, startStroke } from './shadeStroke'
import type { Shade } from './shading'

const s = (...v: Shade[]) => v

describe('press-and-drag shading', () => {
  it('a press alone is a tap: the cell moves to its next shade', () => {
    expect(startStroke(s(0, 0), 0)!.shades).toEqual([1, 0])
    expect(startStroke(s(1, 0), 0)!.shades).toEqual([2, 0])
    expect(startStroke(s(2, 0), 0)!.shades).toEqual([0, 0])
  })

  it('cells dragged over take the shade the pressed cell went to', () => {
    for (const [first, shade] of [[0, 1], [1, 2], [2, 0]] as const) {
      const start = startStroke(s(first, 0, 1, 2), 0)!
      expect(start.stroke.shade).toBe(shade)
      expect(extendStroke(start.shades, start.stroke, [1, 2, 3])).toEqual([shade, shade, shade, shade])
    }
  })

  it('a cell crossed twice keeps the shade', () => {
    const start = startStroke(s(0, 0, 0), 1)!
    const a = extendStroke(start.shades, start.stroke, [2])
    expect(extendStroke(a, start.stroke, [1, 2, 1])).toEqual([0, 1, 1])
  })

  it('cancelling puts everything back', () => {
    const before = s(1, 2, 0)
    const start = startStroke(before, 2)!
    extendStroke(start.shades, start.stroke, [0, 1])
    expect(cancelStroke(start.stroke)).toBe(before)
  })

  it('ignores a press off the board', () => {
    expect(startStroke(s(0, 0), 5)).toBeNull()
    expect(startStroke(s(0, 0), -1)).toBeNull()
  })
})
