import { useCallback, useMemo, useRef, useState } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { BoardArt } from './BoardArt'
import { Minimap } from './Minimap'
import { Ripple } from './Ripple'
import { useBoardGestures } from './useBoardGestures'
import { useBoardView } from './useBoardView'
import { useRecentActivity } from './useRecentActivity'
import { useWheelZoom } from './useWheelZoom'
import { hitEdge, type Pt, type View } from './view'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  solved: boolean
  locked: boolean
  fitKey: number
  onTap: (edge: number) => void
}

export function Board({ puzzle, marks, solved, locked, fitKey, onTap }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [ripple, setRipple] = useState<{ edge: number; key: number } | null>(null)
  const board = useMemo(() => ({ w: puzzle.width, h: puzzle.height }), [puzzle])
  const { vp, view, viewRef, move: setView, local } = useBoardView(ref, board, fitKey)
  // The overview map shows only while the player pans or zooms, then fades out.
  const nav = useRecentActivity(1500)
  const move = useCallback((next: View) => {
    setView(next)
    nav.poke()
  }, [setView, nav.poke])

  const tapAt = (p: Pt) => {
    if (locked) return
    const v = viewRef.current
    const edge = hitEdge(board.w, board.h, (p.x - v.tx) / v.s, (p.y - v.ty) / v.s)
    if (edge >= 0) {
      onTap(edge)
      setRipple({ edge, key: Date.now() })
    }
  }

  const handlers = useBoardGestures({ ref, board, vp, viewRef, move, local, onTapAt: tapAt })
  useWheelZoom({ ref, board, vp, viewRef, move, local })

  const overflow = view.tx < -1 || view.ty < -1 || view.tx + board.w * view.s > vp.w + 1 || view.ty + board.h * view.s > vp.h + 1

  return (
    <div ref={ref} className={`board${solved ? ' is-solved' : ''}`} {...handlers} onContextMenu={(e) => e.preventDefault()}>
      {vp.w > 0 && (
        <svg width={vp.w} height={vp.h} className="board-svg" aria-label={`${board.w} by ${board.h} puzzle board`} role="img">
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
            <BoardArt puzzle={puzzle} marks={marks} />
            {ripple && <Ripple key={ripple.key} w={board.w} h={board.h} edge={ripple.edge} />}
          </g>
        </svg>
      )}
      {overflow && marks.includes(1) && (
        <Minimap
          puzzle={puzzle}
          marks={marks}
          view={view}
          vp={vp}
          shown={nav.active}
          onHold={nav.hold}
          onMove={(c) => move({ ...view, tx: vp.w / 2 - c.x * view.s, ty: vp.h / 2 - c.y * view.s })}
        />
      )}
    </div>
  )
}
