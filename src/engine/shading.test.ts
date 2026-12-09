import { describe, expect, it } from 'vitest'
import { hasShades, nextShade, noShades, shadeCell } from './shading'

describe('shading', () => {
  it('cycles inside -> outside -> clear', () => {
    expect(nextShade(0)).toBe(1)
    expect(nextShade(1)).toBe(2)
    expect(nextShade(2)).toBe(0)
  })

  it('paints one cell without changing the original', () => {
    const s = noShades(4)
    const a = shadeCell(s, 2)
    expect(a).toEqual([0, 0, 1, 0])
    expect(s).toEqual([0, 0, 0, 0])
    expect(shadeCell(shadeCell(a, 2), 2)).toEqual([0, 0, 0, 0])
  })

  it('ignores cells off the board', () => {
    const s = noShades(4)
    expect(shadeCell(s, 4)).toBe(s)
    expect(shadeCell(s, -1)).toBe(s)
  })

  it('knows when anything is shaded', () => {
    expect(hasShades(noShades(3))).toBe(false)
    expect(hasShades([0, 2, 0])).toBe(true)
  })
})
