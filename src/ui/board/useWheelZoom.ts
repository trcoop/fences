import { useCallback, useEffect, type RefObject } from 'react'
import { clampZoom, panBy, wheelAction, zoomAt, ZOOM_STEP, type Pt, type Size, type View } from './view'

export interface ZoomRequest {
  dir: 1 | -1
  key: number
}

interface Options {
  ref: RefObject<HTMLDivElement | null>
  board: Size
  vp: Size
  viewRef: RefObject<View>
  move: (next: View) => void
  local: (e: { clientX: number; clientY: number }) => Pt
  zoom?: ZoomRequest
}

/**
 * Computer zoom and pan: wheel (see wheelAction), Safari's trackpad pinch (which
 * sends gesture events, not wheel), and the toolbar/keyboard zoom requests.
 */
export function useWheelZoom({ ref, board, vp, viewRef, move, local, zoom }: Options) {
  const zoomBy = useCallback(
    (factor: number, p: Pt) => {
      const v = viewRef.current
      move(zoomAt(v, clampZoom(v.s * factor, board, vp) / v.s, p.x, p.y))
    },
    [board, vp, viewRef, move],
  )

  useEffect(() => {
    const el = ref.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const a = wheelAction(e)
      if (a.kind === 'zoom') zoomBy(a.factor, local(e))
      else move(panBy(viewRef.current, a.dx, a.dy))
    }
    // On touch screens the pointer handlers already do the pinch.
    const fine = window.matchMedia?.('(pointer: fine)').matches
    let last = 1
    const onGesture = (e: Event) => {
      e.preventDefault() // Safari page pinch
      const g = e as Event & { scale: number; clientX: number; clientY: number }
      if (fine && e.type === 'gesturechange') zoomBy(g.scale / last, local(g))
      last = e.type === 'gesturestart' ? 1 : g.scale
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', onGesture)
    el.addEventListener('gesturechange', onGesture)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', onGesture)
      el.removeEventListener('gesturechange', onGesture)
    }
  }, [ref, viewRef, move, local, zoomBy])

  // A new request zooms one step about the middle of the board area.
  const key = zoom?.key
  useEffect(() => {
    if (zoom) zoomBy(zoom.dir > 0 ? ZOOM_STEP : 1 / ZOOM_STEP, { x: vp.w / 2, y: vp.h / 2 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}
