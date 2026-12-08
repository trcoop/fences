import type { Puzzle } from '../../engine/puzzle'
import { loadLastPuzzle } from '../../storage'
import { Logo } from '../components/Logo'
import { SectionHead } from '../components/SectionHead'
import { PuzzleCard } from './PuzzleCard'
import { ResumeCard } from './ResumeCard'
import { usePuzzleRows } from './usePuzzleRows'

interface Props {
  puzzles: Puzzle[]
  onOpen: (id: string) => void
}

export function ListScreen({ puzzles, onOpen }: Props) {
  const rows = usePuzzleRows(puzzles)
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

      {resume && <ResumeCard puzzle={resume.p} marks={resume.marks} onOpen={onOpen} />}

      <section>
        <SectionHead title="Puzzles" aside={`${solvedCount} of ${rows.length} solved`} />
        <ul className="cards">
          {rows.map(({ p, marks, status }) => (
            <li key={p.id}>
              <PuzzleCard puzzle={p} marks={marks} status={status} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </section>

      <footer className="list-foot">More puzzles, hints and checkpoints are on the way.</footer>
    </div>
  )
}
