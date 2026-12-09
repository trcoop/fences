import { useCallback, useEffect, useRef, useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { encodePuzzle } from '../../engine/share'
import { puzzleName, puzzleSize } from '../meta'

export type ShareState = 'idle' | 'copied' | 'failed'

/** A link that opens the puzzle in this app, wherever it is hosted. */
export const shareLink = (code: string) => `${location.origin}${location.pathname}#/s/${code}`

/** Shares a puzzle by the system share sheet, or copies its link and code where there is none. */
export function useShare(puzzle: Puzzle) {
  const [state, setState] = useState<ShareState>('idle')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const flash = (s: ShareState) => {
    setState(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2000)
  }

  const share = useCallback(async () => {
    const code = encodePuzzle(puzzle)
    const url = shareLink(code)
    const text = `A ${puzzleSize(puzzle)} ${puzzleName(puzzle)} Fences puzzle. Code: ${code}`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Fences puzzle', text, url })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        // Otherwise fall through to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      flash('copied')
    } catch {
      flash('failed')
    }
  }, [puzzle])

  return { state, share }
}
