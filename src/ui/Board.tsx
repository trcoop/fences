import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { edgeInfo } from '../engine/board'
import type { Mark, Puzzle } from '../engine/puzzle'
import { Minimap } from './Minimap'
import { clampView, fitView, hitEdge, TAP_SLOP, zoomAt, zoomLimits, type Size, type View } from './view'

interface Props {
  puzzle: Puzzle
  marks: Mark[]
  solved: boolean
  locked: boolean
  fitKey: number
  onTap: (edge: number) => void
}

interface Pt {
  x: number
  y: number
}

type Gesture =
  | { kind: 'idle' }
  | { kind: 'press'; id: number; start: Pt } // may still become a tap
  | { kind: 'pan'; id: number; last: Pt }
  | { kind: 'pinch'; d0: number; mid0: Pt; v0: View }

export function Board({ puzzle, marks, solved, locked, fitKey, onTap }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [vp, setVp] = useState<Size>({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ s: 1, tx: 0, ty: 0 })
  const [ripple, setRipple] = useState<{ edge: number; key: number } | null>(null)
  const fitted = useRef(true)
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<Gesture>({ kind: 'idle' })
  const board = useMemo(() => ({ w: puzzle.width, h: puzzle.height }), [puzzle])
  const viewRef = useRef(view)
  viewRef.current = view

  // Track the viewport. Refit on rotation/resize if the player hasn't moved the board.
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const r = el.getBoundingClientRect()
      const size = { w: r.width, h: r.height }
      if (size.w === 0 || size.h === 0) return
      setVp(size)
      setView((v) => (fitted.current ? fitView(board, size) : clampView(v, board, size)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [board])

  useEffect(() => {
    if (vp.w === 0) return
    fitted.current = true
    setView(fitView(board, vp))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, board])

  const move = useCallback(
    (next: View) => {
      fitted.current = false
      setView(clampView(next, board, vp))
    },
    [board, vp],
  )

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = ref.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const startPinch = () => {
    const [a, b] = [...pointers.current.values()]
    gesture.current = {
      kind: 'pinch',
      d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      mid0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      v0: viewRef.current,
    }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ref.current!.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const n = pointers.current.size
    if (n === 1) gesture.current = { kind: 'press', id: e.pointerId, start: p }
    else if (n === 2) startPinch() // a second finger cancels any pending tap
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const g = gesture.current
    if (g.kind === 'press' && g.id === e.pointerId) {
      if (Math.hypot(p.x - g.start.x, p.y - g.start.y) > TAP_SLOP) {
        gesture.current = { kind: 'pan', id: e.pointerId, last: p }
        const v = viewRef.current
        move({ ...v, tx: v.tx + p.x - g.start.x, ty: v.ty + p.y - g.start.y })
      }
    } else if (g.kind === 'pan' && g.id === e.pointerId) {
      const v = viewRef.current
      gesture.current = { ...g, last: p }
      move({ ...v, tx: v.tx + p.x - g.last.x, ty: v.ty + p.y - g.last.y })
    } else if (g.kind === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const [lo, hi] = zoomLimits(board, vp)
      const s = Math.min(hi, Math.max(lo, (g.v0.s * d) / g.d0))
      const bx = (g.mid0.x - g.v0.tx) / g.v0.s
      const by = (g.mid0.y - g.v0.ty) / g.v0.s
      move({ s, tx: mid.x - bx * s, ty: mid.y - by * s })
    }
  }

  const onPointerEnd = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const g = gesture.current
    pointers.current.delete(e.pointerId)
    if (g.kind === 'press' && g.id === e.pointerId && e.type === 'pointerup') {
      gesture.current = { kind: 'idle' }
      if (locked) return
      const p = local(e)
      const v = viewRef.current
      const edge = hitEdge(board.w, board.h, (p.x - v.tx) / v.s, (p.y - v.ty) / v.s)
      if (edge >= 0) {
        onTap(edge)
        setRipple({ edge, key: Date.now() })
      }
      return
    }
    // After a pinch, the remaining finger may pan but never taps.
    const rest = [...pointers.current.entries()]
    if (rest.length >= 2) startPinch()
    else if (rest.length === 1) gesture.current = { kind: 'pan', id: rest[0][0], last: rest[0][1] }
    else gesture.current = { kind: 'idle' }
  }

  // Wheel: pinch-zoom (ctrl) or mouse wheel zooms; trackpad scroll pans.
  useEffect(() => {
    const el = ref.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const p = local(e)
      const v = viewRef.current
      const zoom = e.ctrlKey || e.metaKey || e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY))
      if (zoom) {
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
        const factor = Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.002))
        const [lo, hi] = zoomLimits(board, vp)
        const target = Math.min(hi, Math.max(lo, v.s * factor))
        move(zoomAt(v, target / v.s, p.x, p.y))
      } else {
        move({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY })
      }
    }
    const stop = (e: Event) => e.preventDefault() // Safari page pinch
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', stop)
    el.addEventListener('gesturechange', stop)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', stop)
      el.removeEventListener('gesturechange', stop)
    }
  }, [board, vp, move])

  const overflow = view.tx < -1 || view.ty < -1 || view.tx + board.w * view.s > vp.w + 1 || view.ty + board.h * view.s > vp.h + 1

  return (
    <div
      ref={ref}
      className={`board${solved ? ' is-solved' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      {vp.w > 0 && (
        <svg width={vp.w} height={vp.h} className="board-svg" aria-label={`${board.w} by ${board.h} puzzle board`} role="img">
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
            <BoardArt puzzle={puzzle} marks={marks} />
            {ripple && <Ripple key={ripple.key} w={board.w} h={board.h} edge={ripple.edge} />}
          </g>
        </svg>
      )}
      {overflow && (
        <Minimap puzzle={puzzle} marks={marks} view={view} vp={vp} onMove={(c) => move({ ...view, tx: vp.w / 2 - c.x * view.s, ty: vp.h / 2 - c.y * view.s })} />
      )}
    </div>
  )
}

function Ripple({ w, h, edge }: { w: number; h: number; edge: number }) {
  const { dir, x, y } = edgeInfo(w, h, edge)
  const cx = dir === 'h' ? x + 0.5 : x
  const cy = dir === 'h' ? y : y + 0.5
  return <circle className="ripple" cx={cx} cy={cy} r={0.32} />
}

export function linePath(w: number, h: number, marks: Mark[], want: Mark): string {
  let d = ''
  for (let e = 0; e < marks.length; e++) {
    if (marks[e] !== want) continue
    const { dir, x, y } = edgeInfo(w, h, e)
    if (want === 1) d += dir === 'h' ? `M${x} ${y}h1` : `M${x} ${y}v1`
    else {
      const cx = dir === 'h' ? x + 0.5 : x
      const cy = dir === 'h' ? y : y + 0.5
      const r = 0.09
      d += `M${cx - r} ${cy - r}l${2 * r} ${2 * r}M${cx + r} ${cy - r}l${-2 * r} ${2 * r}`
    }
  }
  return d
}

export function dotPath(w: number, h: number): string {
  let d = ''
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) d += `M${x} ${y}h0`
  return d
}

const Clues = memo(function Clues({ puzzle }: { puzzle: Puzzle }) {
  const { width: w } = puzzle
  return (
    <g className="clues">
      {puzzle.clues.map((c, i) =>
        c == null ? null : (
          <text key={i} x={(i % w) + 0.5} y={Math.floor(i / w) + 0.5}>
            {c}
          </text>
        ),
      )}
    </g>
  )
})

const BoardArt = memo(function BoardArt({ puzzle, marks }: { puzzle: Puzzle; marks: Mark[] }) {
  const { width: w, height: h } = puzzle
  const dots = useMemo(() => dotPath(w, h), [w, h])
  return (
    <>
      <rect className="board-bg" x={-0.5} y={-0.5} width={w + 1} height={h + 1} rx={0.35} />
      <Clues puzzle={puzzle} />
      <path className="dots" d={dots} />
      <path className="xs" d={linePath(w, h, marks, 2)} />
      <path className="lines" d={linePath(w, h, marks, 1)} />
    </>
  )
})
