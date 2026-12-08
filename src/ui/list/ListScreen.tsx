import { useState } from 'react'
import { DIFFICULTIES, DIFFICULTY_LABEL } from '../../engine/difficulty'
import type { Puzzle } from '../../engine/puzzle'
import { deleteGenerated } from '../../library'
import { loadLastPuzzle } from '../../storage'
import { Button } from '../components/Button'
import { ClockIcon, HelpIcon, PlusIcon, SettingsIcon } from '../components/icons'
import { IconButton } from '../components/IconButton'
import { RuleGuide } from '../hint/RuleGuide'
import { SettingsSheet } from '../settings/SettingsSheet'
import { Logo } from '../components/Logo'
import { SectionHead } from '../components/SectionHead'
import { Sheet } from '../components/Sheet'
import { puzzleName, puzzleSize } from '../meta'
import { BestTimesSheet } from './BestTimesSheet'
import { PuzzleCard } from './PuzzleCard'
import { ResumeCard } from './ResumeCard'
import { usePuzzleRows, type PuzzleRow } from './usePuzzleRows'

interface Props {
  builtIn: Puzzle[]
  generated: Puzzle[]
  onOpen: (id: string) => void
  onNew: () => void
  onLesson: (level: number) => void
}

export function ListScreen({ builtIn, generated, onOpen, onNew, onLesson }: Props) {
  const mine = usePuzzleRows(generated)
  const rows = usePuzzleRows(builtIn)
  const [deleting, setDeleting] = useState<Puzzle | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [bestsOpen, setBestsOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const last = loadLastPuzzle()
  const resume = [...mine, ...rows].find((r) => r.p.id === last && r.status === 'progress')

  const cards = (list: PuzzleRow[], deletable = false) => (
    <ul className="cards">
      {list.map(({ p, marks, status }) => (
        <li key={p.id}>
          <PuzzleCard puzzle={p} marks={marks} status={status} onOpen={onOpen} onDelete={deletable ? setDeleting : undefined} />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="list">
      <header className="hero">
        <Logo size={44} />
        <div>
          <h1>Fences</h1>
          <p>Draw one loop. Each number counts its sides.</p>
        </div>
        <div className="hero-actions">
          <IconButton label="Best times" onClick={() => setBestsOpen(true)}>
            <ClockIcon />
          </IconButton>
          <IconButton label="How to play" onClick={() => onLesson(0)}>
            <HelpIcon />
          </IconButton>
          <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon />
          </IconButton>
        </div>
      </header>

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

      {mine.length > 0 && (
        <section>
          <SectionHead title="Your puzzles" aside={`${mine.filter((r) => r.status === 'solved').length} of ${mine.length} solved`} />
          {cards(mine, true)}
        </section>
      )}

      {DIFFICULTIES.map((d) => {
        const group = rows.filter((r) => r.p.difficulty === d)
        if (!group.length) return null
        return (
          <section key={d}>
            <SectionHead title={DIFFICULTY_LABEL[d]} aside={`${group.filter((r) => r.status === 'solved').length} of ${group.length} solved`} />
            {cards(group)}
          </section>
        )
      })}

      {bestsOpen && <BestTimesSheet onClose={() => setBestsOpen(false)} />}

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

      {guideOpen && <RuleGuide onClose={() => setGuideOpen(false)} onLesson={onLesson} />}

      {deleting && (
        <Sheet
          label="Delete puzzle"
          actions={
            <>
              <Button variant="ghost" onClick={() => setDeleting(null)}>
                Keep
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteGenerated(deleting.id)
                  setDeleting(null)
                }}
              >
                Delete
              </Button>
            </>
          }
        >
          <h2>Delete this puzzle?</h2>
          <p>
            {puzzleName(deleting)} {puzzleSize(deleting)} and its progress will be gone for good.
          </p>
        </Sheet>
      )}
    </div>
  )
}
