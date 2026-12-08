import { useCallback, useState } from 'react'
import { canRedo, canUndo } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { countLines } from '../../progress'
import { Board } from '../board/Board'
import { TopBar } from '../components/TopBar'
import { puzzleName } from '../meta'
import { Toolbar } from './Toolbar'
import { useGame } from './useGame'
import { useShortcuts } from './useShortcuts'
import { WinSheet } from './WinSheet'

interface Props {
  puzzle: Puzzle
  next: Puzzle | null
  onBack: () => void
  onOpen: (id: string) => void
}

export function GameScreen({ puzzle, next, onBack, onOpen }: Props) {
  const { game, solved, showWin, dismissWin, tap, undo, redo, restart } = useGame(puzzle)
  const [fitKey, setFitKey] = useState(0)
  const fit = useCallback(() => setFitKey((n) => n + 1), [])
  useShortcuts({ undo, redo, fit, back: onBack })

  const lines = countLines(game.marks)

  return (
    <div className={`game${solved ? ' is-solved' : ''}`}>
      <TopBar
        title={puzzleName(puzzle.id)}
        subtitle={
          <>
            {puzzle.width} × {puzzle.height}
            <span className="sep">·</span>
            {solved ? 'Solved' : `${lines} ${lines === 1 ? 'line' : 'lines'}`}
          </>
        }
        backLabel="Back to puzzles"
        onBack={onBack}
      />

      <Board puzzle={puzzle} marks={game.marks} solved={solved} locked={solved} fitKey={fitKey} onTap={tap} />

      <Toolbar
        canUndo={canUndo(game)}
        canRedo={canRedo(game)}
        canRestart={game.marks.some((m) => m !== 0)}
        onUndo={undo}
        onRedo={redo}
        onFit={fit}
        onRestart={restart}
      />

      {showWin && <WinSheet next={next} onDismiss={dismissWin} onBack={onBack} onOpen={onOpen} />}
    </div>
  )
}
