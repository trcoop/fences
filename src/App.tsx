import { PUZZLES } from './engine/puzzles'
import { GameScreen } from './ui/game/GameScreen'
import { ListScreen } from './ui/list/ListScreen'
import { useHashRoute } from './ui/useHashRoute'

export function App() {
  const { id, open, back } = useHashRoute()
  const index = PUZZLES.findIndex((p) => p.id === id)
  if (index < 0) return <ListScreen puzzles={PUZZLES} onOpen={open} />
  return (
    <GameScreen
      key={id}
      puzzle={PUZZLES[index]}
      next={PUZZLES[index + 1] ?? null}
      onBack={back}
      onOpen={open}
    />
  )
}
