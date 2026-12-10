import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { clampFrom, clampView, fitView, panBy, type Pt, type Size, type View } from './view'

/** Viewport size and pan/zoom state for a board shown inside `ref`. */
export function useBoardView(ref: RefObject<HTMLDivElement | null>, board: Size, fitKey: number) {
  const [vp, setVp] = useState<Size>({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ s: 1, tx: 0, ty: 0 })
  const fitted = useRef(true)
  const viewRef = useRef(view)
  viewRef.current = view

  // Set by a tap or a hint: layout changes must not move the board after that.
  const held = useRef(false)
  const seen = useRef<{ x: number; y: number; win: string } | null>(null)

  // Track the viewport. Rotating or resizing the window refits an unmoved board.
  // Other layout changes (the hint panel) keep every dot where it is on screen.
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const r = el.getBoundingClientRect()
      const size = { w: r.width, h: r.height }
      if (size.w === 0 || size.h === 0) return
      const prev = seen.current
      const now = { x: r.left, y: r.top, win: `${window.innerWidth}x${window.innerHeight}` }
      seen.current = now
      setVp(size)
      if (!prev || prev.win !== now.win) setView((v) => (fitted.current ? fitView(board, size) : clampView(v, board, size)))
      else if (fitted.current && !held.current) setView(fitView(board, size))
      else if (prev.x !== now.x || prev.y !== now.y) setView((v) => panBy(v, prev.x - now.x, prev.y - now.y))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, board])

  useEffect(() => {
    if (vp.w === 0) return
    fitted.current = true
    held.current = false
    setView(fitView(board, vp))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, board])

  const move = useCallback(
    (next: View) => {
      fitted.current = false
      // Update the ref now: pointer moves can outpace renders, and each step must build on the last.
      const v = clampFrom(viewRef.current, next, board, vp)
      viewRef.current = v
      setView(v)
    },
    [board, vp],
  )

  const hold = useCallback(() => {
    held.current = true
  }, [])

  /** Moves to a view already clamped to the current size (`vp` may lag behind the layout). */
  const show = useCallback((next: View) => {
    fitted.current = false
    viewRef.current = next
    setView(next)
  }, [])

  /** Pointer position relative to the viewport element. */
  const local = useCallback(
    (e: { clientX: number; clientY: number }): Pt => {
      const r = ref.current!.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    },
    [ref],
  )

  return { vp, view, viewRef, move, show, hold, local }
}
