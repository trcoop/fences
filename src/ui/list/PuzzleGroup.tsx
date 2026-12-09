import { useState } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { ChevronIcon } from '../components/icons'
import { PuzzleCard } from './PuzzleCard'
import type { PuzzleRow } from './usePuzzleRows'
import { useGroupOpen } from './useGroupOpen'

interface Props {
  id: string
  title: string
  rows: PuzzleRow[]
  onOpen: (id: string) => void
  /** Cards show their level (for puzzles from any level) and can be deleted. */
  mine?: boolean
  onDelete?: (p: Puzzle) => void
  /** Show this many until "Show all". */
  limit?: number
}

/**
 * A titled group of puzzle cards that folds away. Its header sticks below the
 * list bar while its cards scroll. Groups with something left to play start open.
 */
export function PuzzleGroup({ id, title, rows, onOpen, mine = false, onDelete, limit }: Props) {
  const solved = rows.filter((r) => r.status === 'solved').length
  const [open, toggle] = useGroupOpen(id, solved < rows.length)
  const [all, setAll] = useState(false)
  const cut = limit !== undefined && !all && rows.length > limit + 1
  const shown = cut ? rows.slice(0, limit) : rows
  const bodyId = `group-${id}`
  return (
    <section className={`group${open ? ' is-open' : ''}`}>
      <h2 className="group-head">
        <button aria-expanded={open} aria-controls={bodyId} onClick={toggle}>
          <span className="group-title">{title}</span>
          <span className="group-count">
            {solved === rows.length ? 'All solved' : `${solved} of ${rows.length} solved`}
          </span>
          <ChevronIcon />
        </button>
      </h2>
      {open && (
        <div id={bodyId}>
          <ul className="cards">
            {shown.map(({ p, marks, status }) => (
              <li key={p.id}>
                <PuzzleCard puzzle={p} marks={marks} status={status} showLevel={mine} onOpen={onOpen} onDelete={onDelete} />
              </li>
            ))}
          </ul>
          {limit !== undefined && rows.length > limit + 1 && (
            <button className="group-more" onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `Show all ${rows.length}`}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
