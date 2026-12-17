/** A thin bar for how much of the loop is drawn: lines placed out of the loop's length, never past full. */
export function ProgressBar({ lines, total }: { lines: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((lines / total) * 100)) : 0
  return (
    <span className="loop-progress" role="progressbar" aria-label="Lines drawn" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span className="loop-progress-fill" style={{ width: `${pct}%` }} />
    </span>
  )
}
