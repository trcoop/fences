import { useEffect, useLayoutEffect, type RefObject } from 'react'

/** Applied in turn while the line still overflows: words go first, then pills marked to drop. */
const STEPS = ['is-cramped', 'is-drop-1', 'is-drop-2']

/**
 * Draws a line in when its contents don't fit: `is-cramped` (pills drop their
 * words), then `is-drop-1` and `is-drop-2` (pills marked `drop-1`, `drop-2`
 * go). Checked before every paint and on resize; the line's size never
 * changes, only what it holds.
 */
export function useCramped(ref: RefObject<HTMLElement | null>): void {
  const measure = () => {
    const el = ref.current
    if (!el) return
    el.classList.remove(...STEPS)
    for (const step of STEPS) {
      if (el.scrollWidth <= el.clientWidth + 1) return
      el.classList.add(step)
    }
  }
  useLayoutEffect(measure)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
}
