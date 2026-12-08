import { useCallback, useState } from 'react'
import { canRedo, canUndo } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { hasPlayerMarks } from '../../engine/zeros'
import { countLines } from '../../progress'
import { Board } from '../board/Board'
import { IconButton } from '../components/IconButton'
import { SettingsIcon } from '../components/icons'
import { Toast } from '../components/Toast'
import { TopBar } from '../components/TopBar'
import { puzzleName } from '../meta'
import { SettingsSheet } from '../settings/SettingsSheet'
import { useSettings } from '../settings/useSettings'
import { CheckpointBar } from './CheckpointBar'
import { RestartSheet } from './RestartSheet'
import { Toolbar } from './Toolbar'
import { useGame } from './useGame'
import { useMistakeCheck } from './useMistakeCheck'
import { useShortcuts } from './useShortcuts'
import { WinSheet } from './WinSheet'

interface Props {
  puzzle: Puzzle
  next: Puzzle | null
  onBack: () => void
  onOpen: (id: string) => void
  onTutorial: () => void
}

export function GameScreen({ puzzle, next, onBack, onOpen, onTutorial }: Props) {
  const settings = useSettings()
  const g = useGame(puzzle, settings.autoCross)
  const { game, solved } = g
  const mistakes = useMistakeCheck(puzzle, game.marks)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  // Nothing to clear on an empty board: no confirmation, no restart.
  const canRestart = hasPlayerMarks(puzzle, game.marks) || game.checkpoints.length > 0
  const askRestart = useCallback(() => canRestart && setConfirmRestart(true), [canRestart])
  const [fitKey, setFitKey] = useState(0)
  const fit = useCallback(() => setFitKey((n) => n + 1), [])
  useShortcuts({ undo: g.undo, redo: g.redo, fit, back: onBack, checkpoint: g.checkpoint, check: mistakes.check, restart: askRestart })

  const lines = countLines(game.marks)
  const level = game.checkpoints.length

  return (
    <div className={`game${solved ? ' is-solved' : ''}`}>
      <TopBar
        title={puzzleName(puzzle)}
        subtitle={
          <>
            {puzzle.width} × {puzzle.height}
            <span className="sep">·</span>
            {solved ? 'Solved' : `${lines} ${lines === 1 ? 'line' : 'lines'}`}
          </>
        }
        backLabel="Back to puzzles"
        onBack={onBack}
        action={
          <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon />
          </IconButton>
        }
      />

      <div className="board-wrap">
        <Board
          puzzle={puzzle}
          marks={game.marks}
          levels={g.levels}
          wrong={mistakes.wrong}
          aids={settings}
          solved={solved}
          locked={solved}
          fitKey={fitKey}
          onTap={g.tap}
        />
        {mistakes.message && <Toast key={mistakes.message.id} text={mistakes.message.text} />}
      </div>

      {level > 0 && !solved && <CheckpointBar level={level} onReturn={g.returnToCheckpoint} onKeep={g.keepCheckpoint} />}

      <Toolbar
        canUndo={canUndo(game)}
        canRedo={canRedo(game)}
        canEdit={!solved}
        onUndo={g.undo}
        onRedo={g.redo}
        onCheckpoint={g.checkpoint}
        onCheck={mistakes.check}
        onFit={fit}
      />

      {g.showWin && <WinSheet next={next} onDismiss={g.dismissWin} onBack={onBack} onOpen={onOpen} />}
      {confirmRestart && (
        <RestartSheet
          checkpoints={level}
          onCancel={() => setConfirmRestart(false)}
          onRestart={() => {
            g.restart()
            setConfirmRestart(false)
          }}
        />
      )}
      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          onTutorial={onTutorial}
          onRestart={canRestart ? askRestart : undefined}
        />
      )}
    </div>
  )
}
