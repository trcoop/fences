import { loadBests } from '../../bestTimes'
import { DIFFICULTY_LABEL } from '../../engine/difficulty'
import { formatTime } from '../../timer'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'

export function BestTimesSheet({ onClose }: { onClose: () => void }) {
  const bests = loadBests()
  return (
    <Sheet
      label="Best times"
      align="start"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Best times</h2>
      {bests.length === 0 ? (
        <p>Solve a puzzle to set one.</p>
      ) : (
        <div className="bests">
          <table>
            <thead>
              <tr>
                <th>Puzzle</th>
                <th>No help</th>
                <th>Hints or Check</th>
              </tr>
            </thead>
            <tbody>
              {bests.map((b) => (
                <tr key={`${b.difficulty}-${b.width}x${b.height}`}>
                  <th>
                    {DIFFICULTY_LABEL[b.difficulty]} {b.width} × {b.height}
                  </th>
                  <td>{b.clean === undefined ? '–' : formatTime(b.clean)}</td>
                  <td>{b.aided === undefined ? '–' : formatTime(b.aided)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Sheet>
  )
}
