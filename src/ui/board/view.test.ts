import { describe, expect, it } from 'vitest'
import { edgeIndex } from '../../engine/board'
import { clampFrom, clampView, clampZoom, fitView, focusView, hitCell, hitEdge, wheelAction, ZOOM_STEP, zoomAt } from './view'

describe('hitCell', () => {
  it('finds the cell under a point, or -1 off the board', () => {
    expect(hitCell(3, 2, 0.2, 0.2)).toBe(0)
    expect(hitCell(3, 2, 2.9, 1.5)).toBe(5)
    expect(hitCell(3, 2, -0.1, 1)).toBe(-1)
    expect(hitCell(3, 2, 1, 2)).toBe(-1)
  })
})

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

describe('focusView', () => {
  const board = { w: 30, h: 30 }
  const vp = { w: 360, h: 400 }
  const onScreen = (v: { s: number; tx: number; ty: number }, x: number, y: number) =>
    x * v.s + v.tx >= 0 && x * v.s + v.tx <= vp.w && y * v.s + v.ty >= 0 && y * v.s + v.ty <= vp.h
  it('zooms in on a small area of a big board and puts it on screen', () => {
    const fit = fitView(board, vp)
    const v = focusView({ x0: 25, y0: 25, x1: 27, y1: 26 }, board, vp, fit)
    expect(v.s).toBeGreaterThan(fit.s)
    expect(onScreen(v, 25, 25) && onScreen(v, 27, 26)).toBe(true)
  })
  it('leaves the view alone when the area is already readable and visible', () => {
    const cur = { s: 40, tx: -100, ty: -100 }
    expect(focusView({ x0: 5, y0: 5, x1: 6, y1: 6 }, board, vp, cur)).toEqual(cur)
  })
})

describe('wheelAction', () => {
  const ev = (o: Partial<WheelEvent>) => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, ...o })

  it('pans on a plain scroll or swipe, however fast', () => {
    expect(wheelAction(ev({ deltaY: 120 }))).toEqual({ kind: 'pan', dx: -0, dy: -120 })
    expect(wheelAction(ev({ deltaX: 3, deltaY: -2 }))).toEqual({ kind: 'pan', dx: -3, dy: 2 })
    expect(wheelAction(ev({ deltaY: 3, deltaMode: 1 }))).toEqual({ kind: 'pan', dx: -0, dy: -48 })
  })

  it('zooms on pinch (ctrl) or cmd+scroll, a bounded amount per event', () => {
    for (const mod of [{ ctrlKey: true }, { metaKey: true }]) {
      const out = wheelAction(ev({ deltaY: 4, ...mod }))
      const huge = wheelAction(ev({ deltaY: -600, ...mod }))
      expect(out.kind === 'zoom' && out.factor < 1).toBe(true)
      expect(huge.kind === 'zoom' && huge.factor > 1 && huge.factor <= 2).toBe(true)
    }
  })
})

describe('closest zoom', () => {
  const vp = { w: 1200, h: 700 }

  it('reaches 160 px a cell on a big board, and 3x the fit on a small one', () => {
    expect(clampZoom(1e6, { w: 25, h: 25 }, vp)).toBe(160)
    expect(clampZoom(1e6, { w: 5, h: 5 }, vp)).toBe(fitView({ w: 5, h: 5 }, vp).s * 3)
  })

  it('takes several presses of + to get there', () => {
    const board = { w: 10, h: 10 }
    let s = fitView(board, vp).s
    let presses = 0
    while (clampZoom(s * ZOOM_STEP, board, vp) > s) s = clampZoom(s * ZOOM_STEP, board, vp), presses++
    expect(presses).toBeGreaterThanOrEqual(4)
  })
})

describe('clampFrom', () => {
  const board = { w: 7, h: 7 }
  it('does not snap a board left outside the limits by a layout change', () => {
    const vp = { w: 300, h: 600 }
    const stranded = { s: 50, tx: 300, ty: 400 } // off the far side of this viewport
    const next = clampFrom(stranded, { ...stranded, tx: stranded.tx + 3 }, board, vp)
    expect(next.tx).toBe(stranded.tx) // no further out, no jump in
    expect(clampFrom(stranded, { ...stranded, tx: 200 }, board, vp).tx).toBe(200) // moving back in follows the finger
  })
  it('clamps like clampView when the start is inside the limits', () => {
    const vp = { w: 300, h: 600 }
    const v = fitView(board, vp)
    const far = { ...v, tx: 5000 }
    expect(clampFrom(v, far, board, vp)).toEqual(clampView(far, board, vp))
  })
})
