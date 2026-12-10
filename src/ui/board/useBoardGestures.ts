import { useRef, type PointerEvent, type RefObject } from 'react'
import { clampZoom, panBy, span, TAP_SLOP, type Pt, type Size, type View } from './view'

type Gesture =
  | { kind: 'idle' }
  | { kind: 'press'; id: number; start: Pt } // may still become a tap
  | { kind: 'pan'; id: number; last: Pt }
  | { kind: 'paint'; id: number; last: Pt } // shading mode: one finger paints cells
  | { kind: 'pinch'; d0: number; mid0: Pt; v0: View }

interface Options {
  ref: RefObject<HTMLDivElement | null>
  board: Size
  vp: Size
  viewRef: RefObject<View>
  move: (next: View) => void
  local: (e: { clientX: number; clientY: number }) => Pt
  /** Called with the screen point of a press that never became a pan or pinch. */
  onTapAt: (p: Pt) => void
  /** Shading mode: a one-finger press on the board paints instead of panning. */
  paint?: StrokeHandlers
}

/** Screen-point painting; `start` returns false when the press isn't on a cell. */
export interface StrokeHandlers {
  start: (p: Pt) => boolean
  to: (from: Pt, to: Pt) => void
  cancel: () => void
}

/**
 * Tap, drag-to-pan and pinch-to-zoom pointer handlers. With `paint`, a press on
 * the board paints at once and a one-finger drag keeps painting; a second finger
 * calls the stroke off and pinches (which also pans), and a press off the board
 * still pans.
 */
export function useBoardGestures({ ref, board, vp, viewRef, move, local, onTapAt, paint }: Options) {
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<Gesture>({ kind: 'idle' })

  const startPinch = () => {
    const [a, b] = [...pointers.current.values()]
    const { d, mid } = span(a, b)
    gesture.current = { kind: 'pinch', d0: Math.max(1, d), mid0: mid, v0: viewRef.current }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ref.current!.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const n = pointers.current.size
    if (n === 1) {
      gesture.current = paint?.start(p) ? { kind: 'paint', id: e.pointerId, last: p } : { kind: 'press', id: e.pointerId, start: p }
    } else if (n === 2) {
      if (gesture.current.kind === 'paint') paint?.cancel()
      startPinch() // a second finger cancels any pending tap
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
      else paint?.to(g.last, local(e))
      gesture.current = { kind: 'idle' }
      return
    }
    if (g.kind === 'press' && g.id === e.pointerId && e.type === 'pointerup') {
      gesture.current = { kind: 'idle' }
      onTapAt(local(e))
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
