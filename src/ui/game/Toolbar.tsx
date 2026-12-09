import { useRef, type ReactNode } from 'react'
import { useCramped } from './useCramped'

interface Props {
  /** What fits the moment: checkpoint controls, a check result, a lock action. */
  context: ReactNode
  /** Fit and zoom, at the end of the context line. */
  view: ReactNode
  /** The tools used all the time. */
  tools: ReactNode
}

/**
 * The bar under the board: a context line above the main tools. Both lines keep
 * a fixed height whatever they hold, so the board never moves, and nothing opens
 * over the puzzle.
 */
export function Toolbar({ context, view, tools }: Props) {
  const items = useRef<HTMLDivElement>(null)
  useCramped(items)
  return (
    <nav className="toolbar" aria-label="Board tools">
      <div className="tool-context">
        <div className="tool-context-items" ref={items}>{context}</div>
        <div className="tool-view">{view}</div>
      </div>
      <div className="tool-main">{tools}</div>
    </nav>
  )
}
