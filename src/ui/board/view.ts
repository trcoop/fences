import { edgeIndex } from '../../engine/board'

/** Screen transform: screen = board * s + (tx, ty). One board unit is one cell. */
export interface View {
  s: number
  tx: number
  ty: number
}

export interface Pt {
  x: number
  y: number
}

export interface Size {
  w: number
  h: number
}

const PAD = 14
/** The board's background extends half a cell past its outer dots. */
const MARGIN = 0.5
const FIT_MAX = 84 // px per cell when fitting small boards
/** Closest zoom: this many px per cell, or ZOOM_FIT times the fitted size if more. */
const ZOOM_MAX = 160
const ZOOM_FIT = 3
export const TAP_SLOP = 8
/** Shading: holding a press this long without moving arms drag-painting. */
export const HOLD_MS = 300

export function fitView(board: Size, vp: Size): View {
  const s = Math.max(1, Math.min((vp.w - 2 * PAD) / (board.w + 2 * MARGIN), (vp.h - 2 * PAD) / (board.h + 2 * MARGIN), FIT_MAX))
  return { s, tx: (vp.w - board.w * s) / 2, ty: (vp.h - board.h * s) / 2 }
}

export function zoomLimits(board: Size, vp: Size): [number, number] {
  const fit = fitView(board, vp).s
  return [fit * 0.75, Math.max(fit * ZOOM_FIT, ZOOM_MAX)]
}

export function clampZoom(s: number, board: Size, vp: Size): number {
  const [lo, hi] = zoomLimits(board, vp)
  return Math.min(hi, Math.max(lo, s))
}

/** Keep the board on screen: small boards stay inside, big ones cover the viewport. */
export function clampView(v: View, board: Size, vp: Size): View {
  const s = clampZoom(v.s, board, vp)
  const axis = (t: number, len: number, room: number) => {
    const a = PAD + MARGIN * s, b = room - len - PAD - MARGIN * s
    return Math.min(Math.max(a, b), Math.max(Math.min(a, b), t))
  }
  return { s, tx: axis(v.tx, board.w * s, vp.w), ty: axis(v.ty, board.h * s, vp.h) }
}

/**
 * Like clampView for a move that starts at `prev`. If the viewport has grown
 * since (a closed hint panel) and `prev` is now outside the limits, the board
 * stays where it is until the move carries it back in, instead of snapping first.
 */
export function clampFrom(prev: View, next: View, board: Size, vp: Size): View {
  const s = clampZoom(next.s, board, vp)
  const axis = (t: number, from: number, len: number, room: number) => {
    const a = PAD + MARGIN * s, b = room - len - PAD - MARGIN * s
    const lo = Math.min(Math.min(a, b), from), hi = Math.max(Math.max(a, b), from)
    return Math.min(hi, Math.max(lo, t))
  }
  return { s, tx: axis(next.tx, prev.tx, board.w * s, vp.w), ty: axis(next.ty, prev.ty, board.h * s, vp.h) }
}

/** Zoom by `factor` keeping the screen point (px, py) fixed. */
export function zoomAt(v: View, factor: number, px: number, py: number): View {
  const s = v.s * factor
  return { s, tx: px - ((px - v.tx) / v.s) * s, ty: py - ((py - v.ty) / v.s) * s }
}

export const panBy = (v: View, dx: number, dy: number): View => ({ ...v, tx: v.tx + dx, ty: v.ty + dy })

/** Distance between two screen points and the point halfway. */
export function span(a: Pt, b: Pt): { d: number; mid: Pt } {
  return { d: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
}

/**
 * The edge whose diamond (between its two dots and the two neighbouring cell
 * centres) contains board point (bx, by), or -1.
 */
/** The cell under a board point (row-major), or -1 off the board. */
export function hitCell(w: number, h: number, bx: number, by: number): number {
  const x = Math.floor(bx), y = Math.floor(by)
  return x >= 0 && x < w && y >= 0 && y < h ? y * w + x : -1
}

export function hitEdge(w: number, h: number, bx: number, by: number): number {
  let best = -1
  let bestD = 0.5
  const hx = Math.floor(bx), hy = Math.round(by)
  if (hx >= 0 && hx < w && hy >= 0 && hy <= h) {
    const d = Math.abs(bx - (hx + 0.5)) + Math.abs(by - hy)
    if (d <= bestD) { best = edgeIndex(w, h, 'h', hx, hy); bestD = d }
  }
  const vx = Math.round(bx), vy = Math.floor(by)
  if (vx >= 0 && vx <= w && vy >= 0 && vy < h) {
    const d = Math.abs(bx - vx) + Math.abs(by - (vy + 0.5))
    if (d < bestD) best = edgeIndex(w, h, 'v', vx, vy)
  }
  return best
}

/** Readable zoom when showing a hint area (px per cell), unless the area needs less. */
const FOCUS_CELL = 52
const FOCUS_MIN = 26

/**
 * A view that shows `box` (board units) with some room around it: keeps the
 * current zoom when the box already fits on screen readably, else zooms to it.
 */
export function focusView(box: { x0: number; y0: number; x1: number; y1: number }, board: Size, vp: Size, cur: View): View {
  const pad = 1
  const bw = box.x1 - box.x0 + 2 * pad, bh = box.y1 - box.y0 + 2 * pad
  const fitsAt = (s: number) => bw * s <= vp.w && bh * s <= vp.h
  const fitBox = Math.min(vp.w / bw, vp.h / bh)
  let s = cur.s
  if (!fitsAt(s) || s < FOCUS_MIN) s = Math.min(fitBox, Math.max(FOCUS_CELL, cur.s))
  s = clampZoom(s, board, vp)
  const inView = (t: number, a: number, b: number, room: number) => a * s + t >= 0 && b * s + t <= room
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2
  // Pan only along an axis where the box (with room) is off screen, or after a zoom change.
  const keep = s === cur.s
  const tx = keep && inView(cur.tx, box.x0 - pad, box.x1 + pad, vp.w) ? cur.tx : vp.w / 2 - cx * s
  const ty = keep && inView(cur.ty, box.y0 - pad, box.y1 + pad, vp.h) ? cur.ty : vp.h / 2 - cy * s
  return clampView({ s, tx, ty }, board, vp)
}

type Wheel = Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'metaKey'>

/** One + or - press. */
export const ZOOM_STEP = 1.35

/**
 * Mac convention: pinch (sent as ctrl+wheel) or cmd/ctrl+scroll zooms; any other
 * scroll or swipe pans. Wheel deltas can't tell a mouse from a trackpad.
 */
export function wheelAction(e: Wheel): { kind: 'zoom'; factor: number } | { kind: 'pan'; dx: number; dy: number } {
  const unit = e.deltaMode === 1 ? 16 : 1
  if (!e.ctrlKey && !e.metaKey) return { kind: 'pan', dx: -e.deltaX * unit, dy: -e.deltaY * unit }
  const dy = Math.max(-50, Math.min(50, e.deltaY * unit))
  return { kind: 'zoom', factor: Math.exp(-dy * 0.012) }
}
