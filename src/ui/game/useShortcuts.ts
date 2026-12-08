import { useEffect } from 'react'

interface Actions {
  undo: () => void
  redo: () => void
  fit: () => void
  back: () => void
}

/** Keyboard: Ctrl/Cmd+Z, Shift+Z or Y, F to fit, Escape to leave. */
export function useShortcuts({ undo, redo, fit, back }: Actions) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && k === 'y') {
        e.preventDefault()
        redo()
      } else if (!mod && k === 'f') fit()
      else if (k === 'escape') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, fit, back])
}
