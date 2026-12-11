import type { XTipView } from './useXTip'

function text(v: XTipView) {
  switch (v.kind) {
    case 'x':
      return (
        <>
          <strong>Tip {v.index + 1} of {v.total}:</strong> {v.why} {v.half ? 'Tap it once more for an x.' : 'Tap the glowing side twice for an x.'}
        </>
      )
    case 'line':
      return (
        <>
          <strong>Last step:</strong> {v.why} Draw the glowing line.
        </>
      )
    case 'done':
      return (
        <>
          <strong>Nice!</strong> The x’s showed you the line. Marking x’s is how puzzles get solved.
        </>
      )
    case 'mistake':
      return (
        <>
          <strong>Hmm:</strong> something here doesn’t add up. Check {v.clue ? 'this number' : 'the lines at this dot'}.
        </>
      )
    case 'generic':
      return (
        <>
          <strong>Tip:</strong> tap a side twice for an x. Marking sides that can’t be lines is how puzzles get solved.
        </>
      )
  }
}

/** In the context line, so the board never moves and nothing covers it; see useXTip. */
export function XTip({ view, onDismiss }: { view: XTipView; onDismiss: () => void }) {
  return (
    <p className="x-tip" role="status">
      <span>{text(view)}</span>
      <button onClick={onDismiss} aria-label="Dismiss tip">
        ×
      </button>
    </p>
  )
}
