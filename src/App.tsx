import { useCallback, useState, useSyncExternalStore } from 'react'
import { PUZZLES } from './engine/puzzles'
import { generatedPuzzles, subscribeGenerated } from './library'
import { markTutorialSeen, tutorialSeen } from './settings'
import { GameScreen } from './ui/game/GameScreen'
import { ListScreen } from './ui/list/ListScreen'
import { NewPuzzleScreen } from './ui/new/NewPuzzleScreen'
import { Tutorial } from './ui/tutorial/Tutorial'
import { useHashRoute } from './ui/useHashRoute'

export function App() {
  const { route, open, openNew, back } = useHashRoute()
  const generated = useSyncExternalStore(subscribeGenerated, generatedPuzzles)
  // Opens by itself on a first visit; replayable from settings and the list.
  const [tutorial, setTutorial] = useState(() => !tutorialSeen())
  const openTutorial = useCallback(() => setTutorial(true), [])
  const closeTutorial = useCallback(() => {
    markTutorialSeen()
    setTutorial(false)
  }, [])

  if (tutorial) return <Tutorial onClose={closeTutorial} />
  if (route.kind === 'new') return <NewPuzzleScreen onBack={back} onMade={open} />
  if (route.kind === 'puzzle') {
    const index = PUZZLES.findIndex((p) => p.id === route.id)
    const puzzle = index >= 0 ? PUZZLES[index] : generated.find((p) => p.id === route.id)
    if (puzzle)
      return (
        <GameScreen
          key={puzzle.id}
          puzzle={puzzle}
          next={index >= 0 ? (PUZZLES[index + 1] ?? null) : null}
          onBack={back}
          onOpen={open}
          onTutorial={openTutorial}
        />
      )
  }
  return <ListScreen builtIn={PUZZLES} generated={generated} onOpen={open} onNew={openNew} onTutorial={openTutorial} />
}
