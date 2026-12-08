import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { clampView, fitView, type Pt, type Size, type View } from './view'

/** Viewport size and pan/zoom state for a board shown inside `ref`. */
export function useBoardView(ref: RefObject<HTMLDivElement | null>, board: Size, fitKey: number) {
  const [vp, setVp] = useState<Size>({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ s: 1, tx: 0, ty: 0 })
  const fitted = useRef(true)
  const viewRef = useRef(view)
  viewRef.current = view

  // Track the viewport. Refit on rotation/resize if the player hasn't moved the board.
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const r = el.getBoundingClientRect()
      const size = { w: r.width, h: r.height }
      if (size.w === 0 || size.h === 0) return
      setVp(size)
      setView((v) => (fitted.current ? fitView(board, size) : clampView(v, board, size)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, board])

  useEffect(() => {
    if (vp.w === 0) return
    fitted.current = true
    setView(fitView(board, vp))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, board])

  const move = useCallback(
    (next: View) => {
      fitted.current = false
      setView(clampView(next, board, vp))
    },
    [board, vp],
  )

  /** Pointer position relative to the viewport element. */
  const local = useCallback(
    (e: { clientX: number; clientY: number }): Pt => {
      const r = ref.current!.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    },
    [ref],
  )

  return { vp, view, viewRef, move, local }
}
