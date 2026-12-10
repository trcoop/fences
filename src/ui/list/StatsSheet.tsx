import { dateKey } from '../../engine/daily'
import { DIFFICULTIES, DIFFICULTY_LABEL } from '../../engine/difficulty'
import { loadStats, streaks } from '../../stats'
import { formatDuration } from '../../timer'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'

function Tile({ value, label, wide }: { value: string | number; label: string; wide?: boolean }) {
  return (
    <div className={wide ? 'stat-tile is-wide' : 'stat-tile'}>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  )
}

/** Puzzles solved by level, without hints, the daily streak and time spent solving. */
export function StatsSheet({ onClose }: { onClose: () => void }) {
  const s = loadStats()
  const { current, best } = streaks(s.days, dateKey(new Date()))
  const total = DIFFICULTIES.reduce((n, d) => n + s.solved[d], 0)
  const clean = DIFFICULTIES.reduce((n, d) => n + s.clean[d], 0)
  return (
    <Sheet
      label="Stats"
      align="start"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Stats</h2>
      <div className="stat-tiles">
        <Tile value={current} label="Day streak" />
        <Tile value={best} label="Best streak" />
        <Tile value={formatDuration(s.ms)} label="Time solving" wide />
      </div>
      <div className="bests">
        <table>
          <thead>
            <tr>
              <th>Level</th>
              <th>Solved</th>
              <th>No hints</th>
            </tr>
          </thead>
          <tbody>
            {DIFFICULTIES.map((d) => (
              <tr key={d}>
                <th>{DIFFICULTY_LABEL[d]}</th>
                <td>{s.solved[d]}</td>
                <td>{s.clean[d]}</td>
              </tr>
            ))}
            <tr className="stat-total">
              <th>All</th>
              <td>{total}</td>
              <td>{clean}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="stat-note">Each puzzle counts once. Your streak is the days in a row you’ve opened Fences.</p>
    </Sheet>
  )
}
