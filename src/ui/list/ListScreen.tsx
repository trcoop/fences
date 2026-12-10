import { useMemo, useState } from 'react'
import { DIFFICULTIES, DIFFICULTY_LABEL } from '../../engine/difficulty'
import type { Puzzle } from '../../engine/puzzle'
import { deleteGenerated } from '../../library'
import { playOrder } from '../../shelf'
import { loadLastPuzzle } from '../../storage'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { PlusIcon } from '../components/icons'
import { RuleGuide } from '../hint/RuleGuide'
import { puzzleName, puzzleSize } from '../meta'
import { SettingsSheet } from '../settings/SettingsSheet'
import { BestTimesSheet } from './BestTimesSheet'
import { StatsSheet } from './StatsSheet'
import { ListBar } from './ListBar'
import { PuzzleGroup } from './PuzzleGroup'
import { ResumeCard } from './ResumeCard'
import { StreakNote } from './StreakNote'
import { usePuzzleRows } from './usePuzzleRows'
import { DailyGroup } from '../daily/DailyGroup'
import type { DailyState } from '../daily/dailyMaker'
import { OpenShared } from '../share/OpenShared'

interface Props {
  builtIn: Puzzle[]
  generated: Puzzle[]
  daily: DailyState
  /** Why a shared link couldn't open. */
  shareError: string
  onClearShareError: () => void
  onOpen: (id: string) => void
  onNew: () => void
  onLesson: (level: number) => void
}

/** How many of the player's own puzzles show before "Show all". */
const MINE_SHOWN = 4

export function ListScreen({ builtIn, generated, daily, shareError, onClearShareError, onOpen, onNew, onLesson }: Props) {
  const made = usePuzzleRows(generated)
  const rows = usePuzzleRows(builtIn)
  const dailyRows = usePuzzleRows(daily.puzzles)
  // The player's own puzzles: what's left to play first, newest first within each.
  const mine = useMemo(() => playOrder(made), [made])
  const solvedMine = mine.filter((r) => r.status === 'solved').map((r) => r.p.id)
  const [deleting, setDeleting] = useState<Puzzle | null>(null)
  const [clearing, setClearing] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [bestsOpen, setBestsOpen] = useState(false)
  const [statsOpen, setStatsOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const last = loadLastPuzzle()
  const resume = [...dailyRows, ...mine, ...rows].find((r) => r.p.id === last && r.status === 'progress')

  return (
    <div className="list">
      <ListBar onBests={() => setBestsOpen(true)} onStats={() => setStatsOpen(true)} onHelp={() => onLesson(0)} onSettings={() => setSettingsOpen(true)} />

      <main className="list-body">
        <StreakNote />
        <p className="list-tagline">Draw one loop. Each number counts its sides.</p>

        {resume && <ResumeCard puzzle={resume.p} marks={resume.marks} onOpen={onOpen} />}

        <button className="new-card" onClick={onNew}>
          <span className="new-icon">
            <PlusIcon />
          </span>
          <span className="card-text">
            <strong>New puzzle</strong>
            <small>Any size, any level</small>
          </span>
        </button>

        <DailyGroup daily={daily} rows={dailyRows} onOpen={onOpen} />

        {mine.length > 0 && <PuzzleGroup id="mine" title="Your puzzles" rows={mine} onOpen={onOpen} mine onDelete={setDeleting} limit={MINE_SHOWN} />}

        {DIFFICULTIES.map((d) => {
          const group = rows.filter((r) => r.p.difficulty === d)
          return group.length > 0 && <PuzzleGroup key={d} id={d} title={DIFFICULTY_LABEL[d]} rows={group} onOpen={onOpen} />
        })}

        <OpenShared known={[...builtIn, ...daily.puzzles, ...daily.past, ...generated]} onOpen={onOpen} linkError={shareError} onClearLinkError={onClearShareError} />
      </main>

      {bestsOpen && <BestTimesSheet onClose={() => setBestsOpen(false)} />}
      {statsOpen && <StatsSheet onClose={() => setStatsOpen(false)} />}

      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          onTutorial={() => onLesson(0)}
          onRules={() => {
            setSettingsOpen(false)
            setGuideOpen(true)
          }}
          clearSolved={
            solvedMine.length > 0
              ? {
                  count: solvedMine.length,
                  onClear: () => {
                    setSettingsOpen(false)
                    setClearing(true)
                  },
                }
              : undefined
          }
        />
      )}

      {guideOpen && <RuleGuide onClose={() => setGuideOpen(false)} onLesson={onLesson} />}

      {deleting && (
        <ConfirmSheet
          title="Delete this puzzle?"
          confirm="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            deleteGenerated(deleting.id)
            setDeleting(null)
          }}
        >
          {puzzleName(deleting)} {puzzleSize(deleting)} and its progress will be gone for good.
        </ConfirmSheet>
      )}

      {clearing && (
        <ConfirmSheet
          title={solvedMine.length === 1 ? 'Clear 1 solved puzzle?' : `Clear ${solvedMine.length} solved puzzles?`}
          confirm="Clear"
          onCancel={() => setClearing(false)}
          onConfirm={() => {
            deleteGenerated(solvedMine)
            setClearing(false)
          }}
        >
          Solved puzzles you made leave the list. Puzzles you haven't finished and your best times stay.
        </ConfirmSheet>
      )}
    </div>
  )
}
