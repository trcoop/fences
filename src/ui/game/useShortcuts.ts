import { useEffect } from 'react'

interface Actions {
  undo: () => void
  redo: () => void
  fit: () => void
  zoomIn: () => void
  zoomOut: () => void
  back: () => void
  checkpoint: () => void
  check: () => void
  restart: () => void
  hint: () => void
  shade: () => void
}

/** Keyboard: Ctrl/Cmd+Z, Shift+Z or Y, F or 0 to fit, + and - to zoom, P checkpoint, C check, R restart (asks first), H hint, S shading, Escape to leave. */
export function useShortcuts({ undo, redo, fit, zoomIn, zoomOut, back, checkpoint, check, restart, hint, shade }: Actions) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.sheet.is-modal')) return // the open dialog has the keyboard
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && k === 'y') {
        e.preventDefault()
        redo()
      } else if (!mod && (k === 'f' || k === '0')) fit()
      else if (!mod && (k === '+' || k === '=')) zoomIn()
      else if (!mod && (k === '-' || k === '_')) zoomOut()
      else if (!mod && k === 'p') checkpoint()
      else if (!mod && k === 'c') check()
      else if (!mod && k === 'r') restart()
      else if (!mod && k === 'h') hint()
      else if (!mod && k === 's') shade()
      else if (k === 'escape') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, fit, zoomIn, zoomOut, back, checkpoint, check, restart, hint, shade])
}
