import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { PUZZLES } from './engine/puzzles'
import { generatedPuzzles, subscribeGenerated } from './library'
import { levelOf } from './engine/difficulty'
import { lessonOnOpen, markLessonSeen, unlockedLevels } from './lessons'
import { tutorialSeen } from './settings'
import { GameScreen } from './ui/game/GameScreen'
import { ListScreen } from './ui/list/ListScreen'
import { NewPuzzleScreen } from './ui/new/NewPuzzleScreen'
import { Tutorial } from './ui/tutorial/Tutorial'
import { useHashRoute } from './ui/useHashRoute'
import { useDaily } from './ui/daily/useDaily'
import { seedStatsFrom } from './statsSeed'
import { recordVisit } from './stats'
import { dateKey } from './engine/daily'
import { useToday } from './ui/useToday'
import { useSharedLink } from './ui/share/useSharedLink'

export function App() {
  const { route, open, openNew, back } = useHashRoute()
  const generated = useSyncExternalStore(subscribeGenerated, generatedPuzzles)
  const daily = useDaily(route.kind !== 'puzzle')
  // Once per device: count what was solved before stats existed.
  const known = [...PUZZLES, ...daily.puzzles, ...daily.past, ...generated]
  useState(() => (seedStatsFrom(known), recordVisit(dateKey(new Date()))))
  // Coming back to the app on a later day counts that day too.
  const today = useToday()
  useMemo(() => recordVisit(today), [today])
  const shared = useSharedLink(route, known)
  // The Beginner lesson opens by itself on a first visit; unlocked lessons are replayable.
  const [lesson, setLesson] = useState<number | null>(() => (tutorialSeen() ? null : 0))
  const [, setClosed] = useState(0)
  // Records any newly unlocked level, so clearing progress later never re-locks it.
  unlockedLevels()
  const index = route.kind === 'puzzle' ? PUZZLES.findIndex((p) => p.id === route.id) : -1
  const puzzle = route.kind === 'puzzle' ? (index >= 0 ? PUZZLES[index] : [...daily.puzzles, ...daily.past, ...generated].find((p) => p.id === route.id)) : undefined
  // A level's lesson also opens the first time one of its puzzles is opened while unlocked.
  const level = puzzle?.difficulty ? levelOf(puzzle.difficulty) : null
  const showing = lesson ?? (level !== null && lessonOnOpen(level) === 'lesson' ? level : null)
  const closeLesson = useCallback(() => {
    if (showing !== null) markLessonSeen(showing)
    setLesson(null)
    setClosed((n) => n + 1)
  }, [showing])

  if (showing !== null) return <Tutorial key={showing} level={showing} onClose={closeLesson} />
  if (route.kind === 'new') return <NewPuzzleScreen onBack={back} onMade={open} />
  if (puzzle)
    return (
      <GameScreen
        key={puzzle.id}
        puzzle={puzzle}
        next={index >= 0 ? (PUZZLES[index + 1] ?? null) : null}
        onBack={back}
        onOpen={open}
        onLesson={setLesson}
      />
    )
  return (
    <ListScreen
      builtIn={PUZZLES}
      generated={generated}
      daily={daily}
      shareError={shared.error}
      onClearShareError={shared.clear}
      onOpen={open}
      onNew={openNew}
      onLesson={setLesson}
    />
  )
}
