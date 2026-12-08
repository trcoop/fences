import { useCallback, useEffect, useRef, useState } from 'react'
import { apply, canRedo, canUndo, redo, restart, undo, type GameState } from '../engine/history'
import type { Puzzle } from '../engine/puzzle'
import { isSolved } from '../engine/rules'
import { loadGame, saveGame, saveLastPuzzle } from '../storage'
import { Board } from './Board'
import { BackIcon, FitIcon, RedoIcon, RestartIcon, UndoIcon } from './icons'
import { puzzleName } from './meta'

interface Props {
  puzzle: Puzzle
  next: Puzzle | null
  onBack: () => void
  onOpen: (id: string) => void
}

export function GameScreen({ puzzle, next, onBack, onOpen }: Props) {
  const [initial] = useState(() => loadGame(puzzle))
  const [game, setGame] = useState<GameState>(initial.game)
  const [everSolved, setEverSolved] = useState(initial.solved)
  const [fitKey, setFitKey] = useState(0)
  const solvedNow = isSolved(puzzle, game.marks)
  const [showWin, setShowWin] = useState(false)
  const wasSolved = useRef(solvedNow)

  useEffect(() => saveLastPuzzle(puzzle.id), [puzzle.id])

  useEffect(() => {
    if (solvedNow && !wasSolved.current) {
      setShowWin(true)
      setEverSolved(true)
    }
    if (!solvedNow) setShowWin(false)
    wasSolved.current = solvedNow
  }, [solvedNow])

  useEffect(() => saveGame(puzzle, game, everSolved || solvedNow), [puzzle, game, everSolved, solvedNow])

  const tap = useCallback((edge: number) => setGame((g) => apply(g, edge)), [])
  const doUndo = useCallback(() => setGame(undo), [])
  const doRedo = useCallback(() => setGame(redo), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') {
        e.preventDefault()
        if (e.shiftKey) doRedo()
        else doUndo()
      } else if (mod && k === 'y') {
        e.preventDefault()
        doRedo()
      } else if (!mod && k === 'f') setFitKey((n) => n + 1)
      else if (k === 'escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doUndo, doRedo, onBack])

  const lines = game.marks.reduce<number>((n, m) => n + (m === 1 ? 1 : 0), 0)

  return (
    <div className={`game${solvedNow ? ' is-solved' : ''}`}>
      <header className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Back to puzzles">
          <BackIcon />
        </button>
        <div className="title">
          <h1>{puzzleName(puzzle.id)}</h1>
          <p>
            {puzzle.width} × {puzzle.height}
            <span className="sep">·</span>
            {solvedNow ? 'Solved' : `${lines} ${lines === 1 ? 'line' : 'lines'}`}
          </p>
        </div>
        <span className="topbar-spacer" />
      </header>

      <Board puzzle={puzzle} marks={game.marks} solved={solvedNow} locked={solvedNow} fitKey={fitKey} onTap={tap} />

      <nav className="toolbar" aria-label="Board tools">
        <ToolButton label="Undo" onClick={doUndo} disabled={!canUndo(game)}>
          <UndoIcon />
        </ToolButton>
        <ToolButton label="Redo" onClick={doRedo} disabled={!canRedo(game)}>
          <RedoIcon />
        </ToolButton>
        <ToolButton label="Fit" onClick={() => setFitKey((n) => n + 1)}>
          <FitIcon />
        </ToolButton>
        <ToolButton label="Restart" onClick={() => setGame(restart)} disabled={game.marks.every((m) => m === 0)}>
          <RestartIcon />
        </ToolButton>
      </nav>

      {showWin && (
        <div className="win" role="dialog" aria-live="polite" aria-label="Puzzle solved">
          <div className="win-card">
            <div className="win-badge" aria-hidden>
              <svg viewBox="0 0 24 24" width={28} height={28}>
                <path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2>Solved</h2>
            <p>One loop, every clue met. Nicely done.</p>
            <div className="win-actions">
              <button className="btn ghost" onClick={() => setShowWin(false)}>
                View board
              </button>
              {next ? (
                <button className="btn primary" onClick={() => onOpen(next.id)}>
                  Next: {puzzleName(next.id)}
                </button>
              ) : (
                <button className="btn primary" onClick={onBack}>
                  All puzzles
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ToolButton(props: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button className="tool" onClick={props.onClick} disabled={props.disabled} aria-label={props.label}>
      {props.children}
      <span>{props.label}</span>
    </button>
  )
}
