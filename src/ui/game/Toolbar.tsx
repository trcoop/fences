import type { ReactNode } from 'react'

/**
 * The bar under the board, always the same height so the board never moves:
 * a row of actions (or whatever stands in for them) above Undo and Redo.
 */
export function Toolbar({ top, bottom }: { top: ReactNode; bottom: ReactNode }) {
  return (
    <nav className="toolbar" aria-label="Board tools">
      <div className="tool-top">{top}</div>
      <div className="tool-bottom">{bottom}</div>
    </nav>
  )
}
