import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'
import { clampZoom, HOLD_MS, panBy, span, TAP_SLOP, type Pt, type Size, type View } from './view'

type Press = { kind: 'press'; id: number; start: Pt } // may still become a tap, a pan or (shading) a paint
type Gesture =
  | { kind: 'idle' }
  | Press
  | { kind: 'pan'; id: number; last: Pt }
  | { kind: 'paint'; id: number; last: Pt } // shading: held, then dragged
  | { kind: 'pinch'; d0: number; mid0: Pt; v0: View }

interface Options {
  ref: RefObject<HTMLDivElement | null>
  board: Size
  vp: Size
  viewRef: RefObject<View>
  move: (next: View) => void
  local: (e: { clientX: number; clientY: number }) => Pt
  /** Called with the screen point of a press that never became a pan, pinch or paint. */
  onTapAt: (p: Pt) => void
  /** Shading mode: a press held still for HOLD_MS arms painting. */
  paint?: StrokeHandlers
}

/** Screen-point painting. */
export interface StrokeHandlers {
  /** The hold completed at `p`; false when it isn't on a cell (the press carries on). */
  start: (p: Pt) => boolean
  to: (from: Pt, to: Pt) => void
  /** The finger lifted. */
  end: () => void
  /** A second finger or a cancelled touch took over: undo the stroke. */
  cancel: () => void
}

/**
 * Tap, drag-to-pan and pinch-to-zoom pointer handlers. With `paint`, a quick
 * tap or drag works as always; holding still first arms painting, and the drag
 * that follows paints. A second finger calls a stroke off and pinches.
 */
export function useBoardGestures({ ref, board, vp, viewRef, move, local, onTapAt, paint }: Options) {
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<Gesture>({ kind: 'idle' })
  const timer = useRef(0)
  // The hold timer fires after renders: it must see the latest handlers.
  const paintRef = useRef(paint)
  paintRef.current = paint
  useEffect(() => () => clearTimeout(timer.current), [])

  const startPinch = () => {
    const [a, b] = [...pointers.current.values()]
    const { d, mid } = span(a, b)
    gesture.current = { kind: 'pinch', d0: Math.max(1, d), mid0: mid, v0: viewRef.current }
  }

  const armHold = (press: Press) => {
    clearTimeout(timer.current)
    if (!paintRef.current) return
    timer.current = window.setTimeout(() => {
      const p = paintRef.current
      const now = pointers.current.get(press.id)
      if (gesture.current !== press || !p || !now || !p.start(press.start)) return
      gesture.current = { kind: 'paint', id: press.id, last: now }
      p.to(press.start, now) // any small move made while holding
    }, HOLD_MS)
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ref.current!.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const n = pointers.current.size
    if (n === 1) {
      const press: Press = { kind: 'press', id: e.pointerId, start: p }
      gesture.current = press
      armHold(press)
    } else if (n === 2) {
      if (gesture.current.kind === 'paint') paint?.cancel()
      startPinch() // a second finger cancels any pending tap or hold
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const g = gesture.current
    if (g.kind === 'paint' && g.id === e.pointerId) {
      gesture.current = { ...g, last: p }
      paint?.to(g.last, p)
    } else if (g.kind === 'press' && g.id === e.pointerId) {
      if (Math.hypot(p.x - g.start.x, p.y - g.start.y) > TAP_SLOP) {
        gesture.current = { kind: 'pan', id: e.pointerId, last: p }
        move(panBy(viewRef.current, p.x - g.start.x, p.y - g.start.y))
      }
    } else if (g.kind === 'pan' && g.id === e.pointerId) {
      gesture.current = { ...g, last: p }
      move(panBy(viewRef.current, p.x - g.last.x, p.y - g.last.y))
    } else if (g.kind === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const { d, mid } = span(a, b)
      const s = clampZoom((g.v0.s * d) / g.d0, board, vp)
      const bx = (g.mid0.x - g.v0.tx) / g.v0.s
      const by = (g.mid0.y - g.v0.ty) / g.v0.s
      move({ s, tx: mid.x - bx * s, ty: mid.y - by * s })
    }
  }

  const onPointerEnd = (e: PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const g = gesture.current
    pointers.current.delete(e.pointerId)
    if (g.kind === 'paint' && g.id === e.pointerId) {
      if (e.type === 'pointercancel') paint?.cancel()
      else {
        paint?.to(g.last, local(e))
        paint?.end()
      }
      gesture.current = { kind: 'idle' }
      return
    }
    if (g.kind === 'press' && g.id === e.pointerId && e.type === 'pointerup') {
      gesture.current = { kind: 'idle' }
      // Where the finger landed is what it aimed at; it can roll or drift (up to TAP_SLOP) before lifting.
      onTapAt(g.start)
      return
    }
    // After a pinch, the remaining finger may pan but never taps.
    const rest = [...pointers.current.entries()]
    if (rest.length >= 2) startPinch()
    else if (rest.length === 1) gesture.current = { kind: 'pan', id: rest[0][0], last: rest[0][1] }
    else gesture.current = { kind: 'idle' }
  }

  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd }
}
