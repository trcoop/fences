import { useCallback, useState } from 'react'
import { canRedo, canUndo, restart as restartGame } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { hasPlayerMarks } from '../../engine/zeros'
import { countLines } from '../../progress'
import { Board } from '../board/Board'
import { IconButton } from '../components/IconButton'
import { SettingsIcon } from '../components/icons'
import { TopBar } from '../components/TopBar'
import { puzzleName } from '../meta'
import { SettingsSheet } from '../settings/SettingsSheet'
import { useSettings } from '../settings/useSettings'
import { Elapsed } from './Elapsed'
import { LevelNote } from './LevelNote'
import { useTimer } from './useTimer'
import { ActionRow } from './ActionRow'
import { HistoryRow } from './HistoryRow'
import { MarkRow } from './MarkRow'
import { RestartSheet } from './RestartSheet'
import { CheckResult } from './CheckResult'
import { Toolbar } from './Toolbar'
import { useAllowance } from './useAllowance'
import { useGame } from './useGame'
import { useMistakeCheck } from './useMistakeCheck'
import { useShortcuts } from './useShortcuts'
import { WinSheet } from './WinSheet'
import { HintPanel } from '../hint/HintPanel'
import { RuleGuide } from '../hint/RuleGuide'
import { useHint } from '../hint/useHint'

interface Props {
  puzzle: Puzzle
  next: Puzzle | null
  onBack: () => void
  onOpen: (id: string) => void
  onLesson: (level: number) => void
}

export function GameScreen({ puzzle, next, onBack, onOpen, onLesson }: Props) {
  const settings = useSettings()
  const g = useGame(puzzle, settings.autoCross)
  const { game, solved } = g
  const timer = useTimer(puzzle, game, solved)
  const allow = useAllowance(puzzle, game)
  const checker = useMistakeCheck(puzzle, game.marks, allow.useCheck)
  const hints = useHint(puzzle, game.marks, g.place, allow.useHint)
  // Using either one marks the time as helped.
  const aided = (fn: () => void) => () => {
    timer.aid()
    fn()
  }
  const [markOpen, setMarkOpen] = useState(false)
  const mistakes = {
    ...checker,
    check: aided(() => {
      if (solved || allow.checksLeft === 0) return
      hints.close()
      setMarkOpen(false)
      checker.check(g.settle())
    }),
  }
  const lockIn = () => {
    const dropped = g.lockIn()
    timer.shorten(dropped)
    allow.shorten(dropped)
    checker.dismiss()
    setMarkOpen(false)
  }
  const hint = { ...hints, show: aided(hints.show) }
  const [guideOpen, setGuideOpen] = useState(false)
  // Any other change to the board closes the hint, so it never explains a position that is gone.
  const closing = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => {
    hint.close()
    setMarkOpen(false)
    fn(...a)
  }
  const toggleHint = useCallback(() => (hint.state.kind === 'closed' ? hint.show() : hint.close()), [hint])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  // Nothing to clear on an empty board: no confirmation, no restart.
  const canRestart = hasPlayerMarks(puzzle, game.marks) || game.checkpoints.length > 0 || !!game.locked || allow.spent
  const askRestart = useCallback(() => canRestart && setConfirmRestart(true), [canRestart])
  const [fitKey, setFitKey] = useState(0)
  const fit = useCallback(() => setFitKey((n) => n + 1), [])
  const [zoom, setZoom] = useState<{ dir: 1 | -1; key: number }>()
  const zoomIn = useCallback(() => setZoom((z) => ({ dir: 1, key: (z?.key ?? 0) + 1 })), [])
  const zoomOut = useCallback(() => setZoom((z) => ({ dir: -1, key: (z?.key ?? 0) + 1 })), [])
  const undo = useCallback(() => (hint.close(), setMarkOpen(false), g.undo()), [hint, g])
  const redo = useCallback(() => (hint.close(), setMarkOpen(false), g.redo()), [hint, g])
  useShortcuts({ undo, redo, fit, zoomIn, zoomOut, back: markOpen ? () => setMarkOpen(false) : hint.state.kind === 'closed' ? onBack : hint.close, checkpoint: g.checkpoint, check: mistakes.check, restart: askRestart, hint: toggleHint })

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
            <Elapsed read={timer.read} />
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

      <LevelNote difficulty={puzzle.difficulty} />

      <div className="play">
      <div className="board-wrap">
        <Board
          puzzle={puzzle}
          marks={game.marks}
          levels={g.levels}
          lockedMarks={game.locked}
          aids={settings}
          solved={solved}
          locked={solved}
          fitKey={fitKey}
          onTap={closing(g.tap)}
          hint={hint.stage?.marks}
          focus={hint.focus}
          panel={hint.state.kind !== 'closed'}
          zoom={zoom}
        />
      </div>
      {hint.state.kind !== 'closed' && !solved && (
        <HintPanel
          stage={hint.stage}
          index={hint.state.kind === 'open' ? hint.state.stage : 0}
          total={hint.stages.length}
          status={hint.state.kind}
          onNext={hint.next}
          onBack={hint.back}
          onApply={hint.apply}
          onAnother={hint.show}
          onClose={hint.close}
          onGuide={() => setGuideOpen(true)}
        />
      )}
      </div>

      <Toolbar
        top={
          mistakes.result?.shown && !solved ? (
            <CheckResult
              correct={mistakes.result.correct}
              onLock={lockIn}
              onToLock={game.locked ? closing(g.toLock) : undefined}
              onClose={mistakes.dismiss}
            />
          ) : markOpen && !solved ? (
            <MarkRow
              level={level}
              onCheckpoint={closing(g.checkpoint)}
              onRevert={closing(g.returnToCheckpoint)}
              onKeep={closing(g.keepCheckpoint)}
              onLock={mistakes.result?.correct ? lockIn : undefined}
              onToLock={game.locked ? closing(g.toLock) : undefined}
              onClose={() => setMarkOpen(false)}
            />
          ) : (
            <ActionRow
              canEdit={!solved}
              canRestart={canRestart}
              hintOn={hint.state.kind !== 'closed'}
              hintsLeft={allow.hintsLeft}
              checksLeft={allow.checksLeft}
              level={level}
              onHint={toggleHint}
              onCheck={mistakes.check}
              onMark={() => setMarkOpen(true)}
              onRestart={askRestart}
            />
          )
        }
        bottom={
          <HistoryRow canUndo={canUndo(game)} canRedo={canRedo(game)} onUndo={undo} onRedo={redo} onFit={fit} onZoomIn={zoomIn} onZoomOut={zoomOut} />
        }
      />

      {g.showWin && <WinSheet time={timer.read()} newBest={timer.newBest} next={next} onDismiss={g.dismissWin} onBack={onBack} onOpen={onOpen} />}
      {confirmRestart && (
        <RestartSheet
          checkpoints={level}
          onCancel={() => setConfirmRestart(false)}
          onRestart={() => {
            hint.close()
            const after = restartGame(game).past.length
            timer.restart(after)
            // With nothing on the board to clear, there is no Restart step to undo.
            allow.restart(after > game.past.length ? after : 0)
            g.restart()
            setConfirmRestart(false)
          }}
        />
      )}
      {guideOpen && <RuleGuide onClose={() => setGuideOpen(false)} onLesson={onLesson} />}
      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          onTutorial={() => onLesson(0)}
          onRules={() => {
            setSettingsOpen(false)
            setGuideOpen(true)
          }}
        />
      )}
    </div>
  )
}
