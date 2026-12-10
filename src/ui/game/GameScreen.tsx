import { useCallback, useEffect, useState } from 'react'
import { canRedo, canUndo, restart as restartGame } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'
import { hasPlayerMarks } from '../../engine/zeros'
import { countLines } from '../../progress'
import { Board } from '../board/Board'
import { IconButton } from '../components/IconButton'
import { SettingsIcon, UndoToIcon } from '../components/icons'
import { TopBar } from '../components/TopBar'
import { UnsavedNote } from './UnsavedNote'
import { puzzleName } from '../meta'
import { dailyTitle } from '../daily/dailyTitle'
import { SettingsSheet } from '../settings/SettingsSheet'
import { useSettings } from '../settings/useSettings'
import { Elapsed } from './Elapsed'
import { LevelNote } from './LevelNote'
import { useLevelNote } from './useLevelNote'
import { useTimer } from './useTimer'
import { useRecordSolve } from './useRecordSolve'
import { RestartSheet } from './RestartSheet'
import { ShareButton } from './ShareButton'
import { CheckResult } from './CheckResult'
import { CheckpointControls } from './CheckpointControls'
import { Pill } from './Pill'
import { LockPill } from './LockPill'
import { MainTools } from './MainTools'
import { Toolbar } from './Toolbar'
import { ViewControls } from './ViewControls'
import { useAllowance } from './useAllowance'
import { useGame } from './useGame'
import { useShading } from './useShading'
import { ShadeClear } from './ShadeClear'
import { ShadeToggle } from './ShadeToggle'
import { useMistakeCheck } from './useMistakeCheck'
import { useShortcuts } from './useShortcuts'
import { WinSheet } from './WinSheet'
import { useDailyNext } from '../daily/useDailyNext'
import { rememberDailyDay } from '../daily/dailyReturn'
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
  const shading = useShading(puzzle)
  const timer = useTimer(puzzle, game, solved)
  useRecordSolve(puzzle, solved, timer.read)
  const dailyNext = useDailyNext(puzzle, g.showWin, onOpen)
  // Leaving a daily returns to its day on the list.
  useEffect(() => rememberDailyDay(puzzle.id), [puzzle.id])
  const allow = useAllowance(puzzle, game)
  const checker = useMistakeCheck(puzzle, game.marks, allow.useCheck)
  const hints = useHint(puzzle, game.marks, g.place, allow.useHint)
  // Using either one marks the time as helped.
  const aided = (kind: 'hint' | 'check', fn: () => void) => () => {
    timer.aid(kind)
    fn()
  }
  const mistakes = {
    ...checker,
    check: aided('check', () => {
      if (solved || allow.checksLeft === 0) return
      hints.close()
      checker.check(g.settle())
    }),
  }
  const hint = { ...hints, show: aided('hint', hints.show) }
  const note = useLevelNote(puzzle.difficulty)
  const [guideOpen, setGuideOpen] = useState(false)
  // Any other change to the board closes the hint, so it never explains a position that is gone.
  const closing = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => {
    hint.close()
    fn(...a)
  }
  const toggleHint = useCallback(() => (hint.state.kind === 'closed' ? hint.show() : hint.close()), [hint])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  // Nothing to clear on an empty board: no confirmation, no restart.
  const canRestart = hasPlayerMarks(puzzle, game.marks) || game.checkpoints.length > 0 || !!game.locked || allow.spent || shading.any
  const askRestart = useCallback(() => canRestart && setConfirmRestart(true), [canRestart])
  const [fitKey, setFitKey] = useState(0)
  const fit = useCallback(() => setFitKey((n) => n + 1), [])
  const [zoom, setZoom] = useState<{ dir: 1 | -1; key: number }>()
  const zoomIn = useCallback(() => setZoom((z) => ({ dir: 1, key: (z?.key ?? 0) + 1 })), [])
  const zoomOut = useCallback(() => setZoom((z) => ({ dir: -1, key: (z?.key ?? 0) + 1 })), [])
  const undo = useCallback(() => (hint.close(), g.undo()), [hint, g])
  const redo = useCallback(() => (hint.close(), g.redo()), [hint, g])
  const result = mistakes.result
  const checkpoint = useCallback(() => (mistakes.dismiss(), hint.close(), g.checkpoint()), [mistakes, hint, g])
  useShortcuts({ undo, redo, fit, zoomIn, zoomOut, back: result?.shown ? mistakes.dismiss : hint.state.kind === 'closed' ? onBack : hint.close, checkpoint, check: mistakes.check, restart: askRestart, hint: toggleHint, shade: shading.toggle })

  const lines = countLines(game.marks)
  const level = game.checkpoints.length
  const { locked } = game
  const awayFromLock = !!locked && game.marks.some((m, e) => m !== locked[e])
  // Progress past the lock offers Lock again (moving it forward); Unlock shows while the board is at the lock.
  const atLock = !!locked && !awayFromLock
  const toLock = closing(g.toLock)
  const backPill = <Pill label="Back to lock" icon={<UndoToIcon />} onClick={toLock} />
  // With a checkpoint open or Back to lock showing, the line is full: the lock (and
  // Checkpoint, beside Back to lock) is just its icon, so nothing meets the view buttons.
  const lockPill =
    locked || hasPlayerMarks(puzzle, game.marks) ? (
      <LockPill locked={atLock} onClick={closing(atLock ? g.unlock : g.lock)} compact={level > 0 || awayFromLock} />
    ) : null

  return (
    <div className={`game${solved ? ' is-solved' : ''}`}>
      <TopBar
        title={dailyTitle(puzzle) ?? puzzleName(puzzle)}
        subtitle={
          g.unsaved ? (
            <UnsavedNote />
          ) : (
            <>
              {puzzle.width} × {puzzle.height}
              <span className="sep">·</span>
              {solved ? 'Solved' : `${lines} ${lines === 1 ? 'line' : 'lines'}`}
              <Elapsed read={timer.read} />
            </>
          )
        }
        backLabel="Back to puzzles"
        onBack={onBack}
        action={
          <>
            <ShareButton puzzle={puzzle} />
            <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
              <SettingsIcon />
            </IconButton>
          </>
        }
      />

      {note.open && <LevelNote level={note.level} onDismiss={note.dismiss} />}

      <div className="play">
      <div className="board-wrap">
        <Board
          puzzle={puzzle}
          marks={game.marks}
          levels={g.levels}
          aids={settings}
          solved={solved}
          locked={solved}
          fitKey={fitKey}
          onTap={closing(g.tap)}
          hint={hint.stage?.marks}
          focus={hint.focus}
          panel={hint.state.kind !== 'closed' || note.open}
          zoom={zoom}
          shades={shading.shades}
          onCellTap={shading.on && !solved ? shading.paint : undefined}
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
        context={
          solved ? null : result?.shown ? (
            <CheckResult
              correct={result.correct}
              action={
                result.correct !== false ? null : awayFromLock ? (
                  backPill
                ) : level > 0 ? (
                  <Pill label="Revert" icon={<UndoToIcon />} level={level} onClick={closing(g.returnToCheckpoint)} />
                ) : null
              }
            />
          ) : shading.on ? (
            <ShadeClear any={shading.any} canRestore={shading.canRestore} onClear={shading.clearAll} onRestore={shading.restore} />
          ) : (
            <>
              <CheckpointControls level={level} compact={awayFromLock} onCheckpoint={closing(g.checkpoint)} onRevert={closing(g.returnToCheckpoint)} onKeep={closing(g.keepCheckpoint)} />
              {level === 0 && awayFromLock && backPill}
              {lockPill}
            </>
          )
        }
        view={
          <>
            {!solved && <ShadeToggle on={shading.on} onToggle={shading.toggle} />}
            <ViewControls onFit={fit} onZoomIn={zoomIn} onZoomOut={zoomOut} />
          </>
        }
        tools={
          <MainTools
            canEdit={!solved}
            canRestart={canRestart}
            canUndo={canUndo(game)}
            canRedo={canRedo(game)}
            hintOn={hint.state.kind !== 'closed'}
            hintsLeft={allow.hintsLeft}
            checksLeft={allow.checksLeft}
            onRestart={askRestart}
            onHint={toggleHint}
            onCheck={mistakes.check}
            onUndo={undo}
            onRedo={redo}
          />
        }
      />

      {g.showWin && <WinSheet time={timer.read()} newBest={timer.newBest} next={next} onDismiss={g.dismissWin} onBack={onBack} onOpen={onOpen} daily={dailyNext} />}
      {confirmRestart && (
        <RestartSheet
          checkpoints={level}
          shaded={shading.any}
          onCancel={() => setConfirmRestart(false)}
          onRestart={() => {
            hint.close()
            const after = restartGame(game).past.length
            timer.restart(after)
            // With nothing on the board to clear, there is no Restart step to undo.
            allow.restart(after > game.past.length ? after : 0)
            g.restart()
            // Shading is not part of undo: Restart clears it for good.
            shading.clear()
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
