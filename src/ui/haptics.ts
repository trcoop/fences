/**
 * A light haptic tick, best effort: it may do nothing, so never rely on it
 * alone. Uses the Vibration API where there is one (Android, some desktops);
 * iOS Safari has none, but toggling a native switch control (iOS 18+) plays
 * the system's light tick, so a hidden one is clicked instead.
 */
export function tick() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(12)
      return
    }
    switchLabel()?.click()
  } catch {
    // Haptics are a nicety; failing silently is fine.
  }
}

let label: HTMLLabelElement | null | undefined

/** A hidden <label><input type="checkbox" switch></label>, made once; null where switches aren't supported. */
function switchLabel(): HTMLLabelElement | null {
  if (label !== undefined) return label
  label = null
  if (typeof document === 'undefined' || !('switch' in HTMLInputElement.prototype)) return null
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  input.tabIndex = -1
  const el = document.createElement('label')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
  el.append(input)
  // A click on the label must not reach the app's own handlers.
  el.addEventListener('click', (e) => e.stopPropagation())
  document.body.append(el)
  label = el
  return el
}
