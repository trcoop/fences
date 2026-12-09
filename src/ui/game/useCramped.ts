import { useEffect, useLayoutEffect, type RefObject } from 'react'

const CLASS = 'is-cramped'

/**
 * Marks a line `is-cramped` when its contents don't fit, so CSS can draw them
 * in (pills drop their words). Checked before every paint and on resize; the
 * line's size never changes, only what it holds.
 */
export function useCramped(ref: RefObject<HTMLElement | null>): void {
  const measure = () => {
    const el = ref.current
    if (!el) return
    el.classList.remove(CLASS)
    if (el.scrollWidth > el.clientWidth + 1) el.classList.add(CLASS)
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
