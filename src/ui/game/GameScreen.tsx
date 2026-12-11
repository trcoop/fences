import { useCallback, useEffect, useState } from 'react'
import { canRedo, canUndo, lockState, restart as restartGame } from '../../engine/history'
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
import { useXTip } from './useXTip'
import { XTip } from './XTip'
import { IdleAsk } from './IdleAsk'
import { useIdleHint } from './useIdleHint'
import { useTimer } from './useTimer'
import { useRecordSolve } from './useRecordSolve'
import { RestartSheet } from './RestartSheet'
import { ShareButton } from './ShareButton'
import { CheckResult } from './CheckResult'
import { CheckpointControls } from './CheckpointControls'
import { Pill } from './Pill'
import { LockControls } from './LockControls'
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
  const shading = useShading(puzzle, game.checkpoints.length)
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
  // While shading, Undo and Redo step through shading; otherwise through lines.
  const shadeMode = shading.on && !solved
  const shadeUndo = shading.undo
  const shadeRedo = shading.redo
  const undo = useCallback(() => (shadeMode ? shadeUndo() : (hint.close(), g.undo())), [shadeMode, shadeUndo, hint, g])
  const redo = useCallback(() => (shadeMode ? shadeRedo() : (hint.close(), g.redo())), [shadeMode, shadeRedo, hint, g])
  const result = mistakes.result
  const xTip = useXTip(puzzle, game.marks)
  const tipShown = xTip.open && !solved && !result?.shown && !shading.on
  // Anything open holds the wait for the pause hint.
  const busy = solved || g.showWin || settingsOpen || confirmRestart || guideOpen || note.open || hint.state.kind !== 'closed' || shading.on || game.checkpoints.length > 0 || !!result?.shown || xTip.open
  const idleHint = useIdleHint(puzzle, game.marks, busy, hint.show)
  const askShown = idleHint.asking && !busy
  // Each checkpoint also remembers the shading; Revert puts it back, Keep leaves it.
  const shadeCheckpoint = shading.checkpoint
  const setCheckpoint = useCallback(() => (g.checkpoint(), shadeCheckpoint()), [g, shadeCheckpoint])
  const revert = () => (g.returnToCheckpoint(), shading.revert())
  const keep = () => (g.keepCheckpoint(), shading.keep())
  const checkpoint = useCallback(() => (mistakes.dismiss(), hint.close(), setCheckpoint()), [mistakes, hint, setCheckpoint])
  useShortcuts({ undo, redo, fit, zoomIn, zoomOut, back: result?.shown ? mistakes.dismiss : hint.state.kind === 'closed' ? onBack : hint.close, checkpoint, check: mistakes.check, restart: askRestart, hint: toggleHint, shade: shading.toggle })

  const lines = countLines(game.marks)
  const level = game.checkpoints.length
  const lockAt = lockState(game)
  const awayFromLock = lockAt === 'past'
  const toLock = closing(g.toLock)
  const backPill = <Pill label="Back to lock" icon={<UndoToIcon />} onClick={toLock} />
  const lockControls = (
    <LockControls state={lockAt} canLock={hasPlayerMarks(puzzle, game.marks)} onLock={closing(g.lock)} onUnlock={closing(g.unlock)} onBack={toLock} />
  )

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
          starts={g.starts}
          aids={settings}
          solved={solved}
          locked={solved}
          fitKey={fitKey}
          onTap={closing(g.tap)}
          hint={hint.stage?.marks ?? (tipShown ? xTip.board : undefined)}
          focus={hint.focus}
          panel={hint.state.kind !== 'closed' || note.open}
          zoom={zoom}
          shades={shading.shades}
          painter={shading.on && !solved ? shading.painter : undefined}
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
                result.correct !== false ? null : level > 0 ? (
                  <Pill label="Revert" icon={<UndoToIcon />} level={level} onClick={closing(revert)} />
                ) : awayFromLock ? (
                  backPill
                ) : null
              }
            />
          ) : tipShown ? (
            <XTip view={xTip.view!} onDismiss={xTip.dismiss} />
          ) : askShown ? (
            <IdleAsk onYes={idleHint.yes} onNo={idleHint.no} onNever={idleHint.never} />
          ) : shading.on ? (
            <ShadeClear any={shading.any} onClear={shading.clearAll} />
          ) : (
            <>
              <CheckpointControls level={level} onCheckpoint={closing(setCheckpoint)} onRevert={closing(revert)} onKeep={closing(keep)} />
              {level === 0 && lockControls}
            </>
          )
        }
        view={
          tipShown || askShown ? null : (
            <>
              {!solved && <ShadeToggle on={shading.on} onToggle={shading.toggle} />}
              <ViewControls onFit={fit} onZoomIn={zoomIn} onZoomOut={zoomOut} />
            </>
          )
        }
        tools={
          <MainTools
            canEdit={!solved}
            canRestart={canRestart}
            canUndo={shadeMode ? shading.canUndo : canUndo(game)}
            canRedo={shadeMode ? shading.canRedo : canRedo(game)}
            hintOn={hint.state.kind !== 'closed'}
            hintGlow={askShown}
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
            // Shading is not part of line undo: Restart clears it and its own history for good.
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
