import { describe, expect, it } from 'vitest'
import { edgeIndex } from '../../engine/board'
import { clampView, fitView, hitEdge, zoomAt } from './view'

describe('hitEdge', () => {
  it('picks the edge whose diamond holds the point', () => {
    expect(hitEdge(3, 3, 1.5, 0.1)).toBe(edgeIndex(3, 3, 'h', 1, 0))
    expect(hitEdge(3, 3, 1.5, 0.9)).toBe(edgeIndex(3, 3, 'h', 1, 1))
    expect(hitEdge(3, 3, 1.1, 1.5)).toBe(edgeIndex(3, 3, 'v', 1, 1))
    expect(hitEdge(3, 3, 3.2, 2.5)).toBe(edgeIndex(3, 3, 'v', 3, 2))
  })
  it('works just outside the board border', () => {
    expect(hitEdge(3, 3, 0.5, -0.3)).toBe(edgeIndex(3, 3, 'h', 0, 0))
  })
  it('ignores points far off the board', () => {
    expect(hitEdge(3, 3, -2, -2)).toBe(-1)
    expect(hitEdge(3, 3, 1.5, -0.8)).toBe(-1)
  })
})

describe('view', () => {
  const board = { w: 10, h: 10 }
  it('fits and centres the board', () => {
    const v = fitView(board, { w: 400, h: 800 })
    expect(v.s).toBeCloseTo(372 / 11)
    expect(v.tx).toBeCloseTo((400 - (3720 / 11)) / 2)
    expect(v.ty).toBeCloseTo((800 - (3720 / 11)) / 2)
  })
  it('keeps a panned board on screen after a resize', () => {
    const far = { s: 60, tx: -5000, ty: 3000 }
    const vp = { w: 844, h: 390 }
    const v = clampView(far, board, vp)
    expect(v.tx + board.w * v.s).toBeGreaterThan(0)
    expect(v.tx).toBeLessThan(vp.w)
    expect(v.ty + board.h * v.s).toBeGreaterThan(0)
    expect(v.ty).toBeLessThan(vp.h)
  })
  it('zooms around a fixed point', () => {
    const v = zoomAt({ s: 10, tx: 0, ty: 0 }, 2, 50, 50)
    expect((50 - v.tx) / v.s).toBeCloseTo(5)
  })
})
