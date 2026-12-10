import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { Shade } from '../../engine/shading'
import { tick } from '../haptics'
import { PaintCue } from './PaintCue'
import { clueFinished } from '../../engine/aids'
import { findProblems } from '../../engine/problems'
import { BoardArt } from './BoardArt'
import { Feedback } from './Feedback'
import { Ripple } from './Ripple'
import { useBoardGestures, type StrokeHandlers } from './useBoardGestures'
import type { CellPainter } from './painter'
import { cellsAlong } from '../../engine/cellLine'
import { useBoardView } from './useBoardView'
import { useSettled } from './useSettled'
import { useWheelZoom, type ZoomRequest } from './useWheelZoom'
import { HintLayer, type HintMarks } from './HintLayer'
import type { StartMarks } from './StartLayer'
import type { Box } from '../../engine/hints/types'
import { useFocus } from './useFocus'
import { hitCell, hitEdge, type Pt } from './view'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  solved: boolean
  locked: boolean
  fitKey: number
  onTap: (edge: number) => void
  /** Zoom one step; a new key zooms again. */
  zoom?: ZoomRequest
  /** Checkpoint level per edge. */
  levels?: number[]
  aids?: BoardAids
  /** Where checkpoint trials began, drawn under the marks. */
  starts?: StartMarks
  /** Hint highlights, drawn over the marks. */
  hint?: HintMarks
  /** Pan/zoom to show this area; a new key moves there again. */
  focus?: { box: Box; key: string }
  /** A panel beside the board is open. */
  panel?: boolean
  /** Inside/outside notes. */
  shades?: Shade[]
  /** When set, taps and drags paint cells (shading) instead of marking edges. */
  painter?: CellPainter
}

export interface BoardAids {
  impossible: boolean
  dimDone: boolean
  pieceColors: boolean
}

const DEFAULT_AIDS: BoardAids = { impossible: true, dimDone: true, pieceColors: false }

export function Board({ puzzle, marks, solved, locked, fitKey, onTap, levels, starts, aids = DEFAULT_AIDS, hint, focus, panel, zoom, shades, painter }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  /** The held cell while hold-and-drag painting is armed, and the shade it paints. */
  const [armed, setArmed] = useState<{ cell: number; shade: Shade } | null>(null)
  const [ripple, setRipple] = useState<{ edge: number; key: number } | null>(null)
  const board = useMemo(() => ({ w: puzzle.width, h: puzzle.height }), [puzzle])
  const { vp, view, viewRef, move, show, hold, local } = useBoardView(ref, board, fitKey)

  useFocus(focus, ref, board, vp.w > 0, viewRef, show)
  // Opening and closing the panel both resize the board area.
  useLayoutEffect(() => {
    if (!panel) return
    hold()
    return hold
  }, [panel, hold])

  // Aids (see settings): impossible states and finished clues show once they
  // have lasted a moment, and clear as soon as they don't.
  const { impossible, dimDone } = aids
  const keys = useMemo(
    () => (solved ? [] : feedbackKeys(puzzle, marks).filter((k) => (k[0] === 'k' ? dimDone : impossible))),
    [puzzle, marks, solved, impossible, dimDone],
  )
  const settled = useSettled(keys, FEEDBACK_DELAY)
  const shown = useMemo(() => {
    const pick = (prefix: string) => keys.filter((k) => k[0] === prefix && settled.has(k)).map((k) => Number(k.slice(1)))
    return { cells: pick('c'), dots: pick('d'), loop: pick('l'), done: pick('k') }
  }, [keys, settled])

  const tapAt = (p: Pt) => {
    if (locked) return
    hold()
    const v = viewRef.current
    if (painter) {
      const cell = hitCell(board.w, board.h, (p.x - v.tx) / v.s, (p.y - v.ty) / v.s)
      if (cell >= 0) painter.start(cell) // a tap: one cell moves on a shade
      return
    }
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

  const toBoard = (p: Pt): Pt => {
    const v = viewRef.current
    return { x: (p.x - v.tx) / v.s, y: (p.y - v.ty) / v.s }
  }
  const paint: StrokeHandlers | undefined = painter && {
    start: (p) => {
      const b = toBoard(p)
      const cell = hitCell(board.w, board.h, b.x, b.y)
      if (locked || cell < 0) return false
      hold()
      const shade = painter.start(cell)
      if (shade === null) return false
      setArmed({ cell, shade })
      tick()
      return true
    },
    // Every cell on the line between two pointer samples, so fast drags skip none.
    to: (from, to) => painter.extend(cellsAlong(board.w, board.h, toBoard(from), toBoard(to))),
    end: () => setArmed(null),
    cancel: () => {
      painter.cancel()
      setArmed(null)
    },
  }

  const handlers = useBoardGestures({ ref, board, vp, viewRef, move, local, onTapAt: tapAt, paint })
  useWheelZoom({ ref, board, vp, viewRef, move, local, zoom })

  return (
    <div ref={ref} className={`board${solved ? ' is-solved' : ''}${painter ? ' is-shading' : ''}`} {...handlers} onContextMenu={(e) => e.preventDefault()}>
      {vp.w > 0 && (
        <svg width={vp.w} height={vp.h} className="board-svg" aria-label={`${board.w} by ${board.h} puzzle board`} role="img">
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
            <BoardArt puzzle={puzzle} marks={marks} done={shown.done} levels={levels} pieceColors={aids.pieceColors} shades={shades} starts={starts} />
            <Feedback puzzle={puzzle} cells={shown.cells} dots={shown.dots} loop={shown.loop} />
            {hint && <HintLayer w={board.w} h={board.h} marks={hint} />}
            {armed && painter && <PaintCue w={board.w} cell={armed.cell} shade={armed.shade} />}
            {ripple && <Ripple key={ripple.key} w={board.w} h={board.h} edge={ripple.edge} />}
          </g>
        </svg>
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
    if (clue != null && !bad.has(c) && clueFinished(p, marks, c)) keys.push(`k${c}`)
  })
  return keys
}
