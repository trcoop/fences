import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { cellEdges } from '../../engine/board'
import { findProblems } from '../../engine/problems'
import { BoardArt } from './BoardArt'
import { Feedback } from './Feedback'
import { Minimap } from './Minimap'
import { Ripple } from './Ripple'
import { useBoardGestures } from './useBoardGestures'
import { useBoardView } from './useBoardView'
import { useRecentActivity } from './useRecentActivity'
import { useSettled } from './useSettled'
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

  // Aids (on by default; settings come later): impossible states and finished
  // clues show once they have lasted a moment, and clear as soon as they don't.
  const keys = useMemo(() => (solved ? [] : feedbackKeys(puzzle, marks)), [puzzle, marks, solved])
  const settled = useSettled(keys, FEEDBACK_DELAY)
  const shown = useMemo(() => {
    const pick = (prefix: string) => keys.filter((k) => k[0] === prefix && settled.has(k)).map((k) => Number(k.slice(1)))
    return { cells: pick('c'), dots: pick('d'), loop: pick('l'), done: pick('k') }
  }, [keys, settled])

  const tapAt = (p: Pt) => {
    if (locked) return
    const v = viewRef.current
    const edge = hitEdge(board.w, board.h, (p.x - v.tx) / v.s, (p.y - v.ty) / v.s)
    if (edge >= 0) {
      onTap(edge)
      setRipple({ edge, key: Date.now() })
    }
  }

  // iOS Safari: keep drags and double taps from selecting text, zooming the page
  // or opening the callout menu. Taps, pans and pinches run on pointer events,
  // which still fire when the touch defaults are prevented.
  useEffect(() => {
    const el = ref.current!
    const stop = (e: Event) => e.preventDefault()
    const opts = { passive: false }
    const events = ['selectstart', 'contextmenu', 'dblclick', 'touchstart', 'touchmove', 'gesturestart'] as const
    for (const t of events) el.addEventListener(t, stop, opts)
    return () => {
      for (const t of events) el.removeEventListener(t, stop)
    }
  }, [])

  const handlers = useBoardGestures({ ref, board, vp, viewRef, move, local, onTapAt: tapAt })
  useWheelZoom({ ref, board, vp, viewRef, move, local })

  const overflow = view.tx < -1 || view.ty < -1 || view.tx + board.w * view.s > vp.w + 1 || view.ty + board.h * view.s > vp.h + 1

  return (
    <div ref={ref} className={`board${solved ? ' is-solved' : ''}`} {...handlers} onContextMenu={(e) => e.preventDefault()}>
      {vp.w > 0 && (
        <svg width={vp.w} height={vp.h} className="board-svg" aria-label={`${board.w} by ${board.h} puzzle board`} role="img">
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
            <BoardArt puzzle={puzzle} marks={marks} done={shown.done} />
            <Feedback puzzle={puzzle} cells={shown.cells} dots={shown.dots} loop={shown.loop} />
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

const FEEDBACK_DELAY = 1000

/** Keys for what feedback could show now: c (bad clue), d (bad dot), l (loop edge), k (finished clue). */
function feedbackKeys(p: Puzzle, marks: Mark[]): string[] {
  const { cells, dots, loop } = findProblems(p, marks)
  const keys = [...cells.map((c) => `c${c}`), ...dots.map((d) => `d${d}`), ...loop.map((e) => `l${e}`)]
  const bad = new Set(cells)
  p.clues.forEach((clue, c) => {
    if (clue == null || bad.has(c)) return
    const lines = cellEdges(p.width, p.height, c % p.width, Math.floor(c / p.width)).filter((e) => marks[e] === 1).length
    if (lines === clue) keys.push(`k${c}`)
  })
  return keys
}
