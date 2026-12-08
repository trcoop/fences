import { useMemo } from 'react'
import type { Mark, Puzzle } from '../engine/puzzle'
import { isSolved } from '../engine/rules'
import { loadGame, loadLastPuzzle } from '../storage'
import { dotPath, linePath } from './Board'
import { CheckIcon, ChevronIcon } from './icons'
import { Logo } from './Logo'
import { puzzleName } from './meta'

type Status = 'new' | 'progress' | 'solved'

interface Props {
  puzzles: Puzzle[]
  onOpen: (id: string) => void
}

export function ListScreen({ puzzles, onOpen }: Props) {
  const rows = useMemo(
    () =>
      puzzles.map((p) => {
        const { game, solved } = loadGame(p)
        const lines = game.marks.filter((m) => m === 1).length
        const status: Status = solved || isSolved(p, game.marks) ? 'solved' : game.marks.some((m) => m !== 0) ? 'progress' : 'new'
        return { p, marks: game.marks, status, lines }
      }),
    [puzzles],
  )
  const last = loadLastPuzzle()
  const resume = rows.find((r) => r.p.id === last && r.status === 'progress')
  const solvedCount = rows.filter((r) => r.status === 'solved').length

  return (
    <div className="list">
      <header className="hero">
        <Logo size={44} />
        <div>
          <h1>Fences</h1>
          <p>Draw one loop. Each number counts its sides.</p>
        </div>
      </header>

      {resume && (
        <button className="resume" onClick={() => onOpen(resume.p.id)}>
          <Thumb p={resume.p} marks={resume.marks} />
          <span className="resume-text">
            <small>Continue</small>
            <strong>
              {puzzleName(resume.p.id)} · {resume.p.width} × {resume.p.height}
            </strong>
          </span>
          <ChevronIcon />
        </button>
      )}

      <section>
        <div className="section-head">
          <h2>Puzzles</h2>
          <span>
            {solvedCount} of {rows.length} solved
          </span>
        </div>
        <ul className="cards">
          {rows.map(({ p, marks, status }) => (
            <li key={p.id}>
              <button className={`card is-${status}`} onClick={() => onOpen(p.id)}>
                <Thumb p={p} marks={marks} />
                <span className="card-text">
                  <strong>{puzzleName(p.id)}</strong>
                  <small>
                    {p.width} × {p.height}
                  </small>
                </span>
                <StatusChip status={status} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <footer className="list-foot">More puzzles, hints and checkpoints are on the way.</footer>
    </div>
  )
}

function StatusChip({ status }: { status: Status }) {
  if (status === 'solved')
    return (
      <span className="chip solved">
        <CheckIcon /> Solved
      </span>
    )
  if (status === 'progress') return <span className="chip progress">In progress</span>
  return <span className="chip">New</span>
}

function Thumb({ p, marks }: { p: Puzzle; marks: Mark[] }) {
  const { width: w, height: h } = p
  const dots = useMemo(() => dotPath(w, h), [w, h])
  const lines = linePath(w, h, marks, 1)
  const pad = 0.6
  return (
    <svg className="thumb" viewBox={`${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}`} aria-hidden>
      <path className="thumb-dots" d={dots} strokeWidth={Math.max(0.16, w / 40)} />
      <path className="thumb-lines" d={lines} strokeWidth={Math.max(0.22, w / 26)} />
    </svg>
  )
}
