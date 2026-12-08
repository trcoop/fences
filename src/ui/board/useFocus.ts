import { useEffect, type RefObject } from 'react'
import type { Box } from '../../engine/hints/types'
import { focusView, type Size, type View } from './view'

const DURATION = 320

/**
 * Glides the board to show `focus.box` when its key changes, and at no other
 * time: not when the board area resizes.
 */
export function useFocus(
  focus: { box: Box; key: string } | undefined,
  ref: RefObject<HTMLDivElement | null>,
  board: Size,
  ready: boolean,
  viewRef: RefObject<View>,
  setView: (v: View) => void,
) {
  const key = focus?.key
  useEffect(() => {
    if (!focus || !ready) return
    // Measured now: the hint panel has just changed the layout.
    const { width, height } = ref.current!.getBoundingClientRect()
    const vp = { w: width, h: height }
    const from = viewRef.current
    const to = focusView(focus.box, board, vp, from)
    if (to.s === from.s && to.tx === from.tx && to.ty === from.ty) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return setView(to)
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION)
      const k = 1 - Math.pow(1 - t, 3)
      const lerp = (a: number, b: number) => a + (b - a) * k
      // Interpolate in board space so the zoom feels centred.
      setView({ s: lerp(from.s, to.s), tx: lerp(from.tx, to.tx), ty: lerp(from.ty, to.ty) })
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key, ready, board])
}
