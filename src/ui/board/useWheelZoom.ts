import { useEffect, type RefObject } from 'react'
import { clampZoom, panBy, zoomAt, type Pt, type Size, type View } from './view'

interface Options {
  ref: RefObject<HTMLDivElement | null>
  board: Size
  vp: Size
  viewRef: RefObject<View>
  move: (next: View) => void
  local: (e: { clientX: number; clientY: number }) => Pt
}

/** Wheel: pinch-zoom (ctrl) or mouse wheel zooms; trackpad scroll pans. */
export function useWheelZoom({ ref, board, vp, viewRef, move, local }: Options) {
  useEffect(() => {
    const el = ref.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const p = local(e)
      const v = viewRef.current
      const zoom = e.ctrlKey || e.metaKey || e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY))
      if (zoom) {
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
        const factor = Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.002))
        const target = clampZoom(v.s * factor, board, vp)
        move(zoomAt(v, target / v.s, p.x, p.y))
      } else {
        move(panBy(v, -e.deltaX, -e.deltaY))
      }
    }
    const stop = (e: Event) => e.preventDefault() // Safari page pinch
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', stop)
    el.addEventListener('gesturechange', stop)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', stop)
      el.removeEventListener('gesturechange', stop)
    }
  }, [ref, board, vp, viewRef, move, local])
}
