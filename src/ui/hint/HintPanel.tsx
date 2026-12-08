import { useState } from 'react'
import type { Stage } from './hintStages'
import { WhyButton } from '../why/WhyButton'
import { RuleExample } from './RuleExample'

interface Props {
  stage: Stage | null
  index: number
  total: number
  /** 'done' after applying, 'none' when no safe step can be found, 'out' when none are left. */
  status: 'open' | 'done' | 'none' | 'out'
  onNext: () => void
  onBack: () => void
  onApply: () => void
  onAnother: () => void
  onClose: () => void
  onGuide: () => void
}

const CLOSED = {
  done: ['Done', 'Placed. Undo takes it back.'],
  none: ['No safe step', 'No safe step can be found. Something may be off: try Check.'],
  out: ['No hints left', 'You have used every hint for this puzzle. Restart gives them back.'],
}

/**
 * The hint, in the page layout beside or below the board (never over it), so the
 * area it explains stays in view.
 */
export function HintPanel({ stage, index, total, status, onNext, onBack, onApply, onAnother, onClose, onGuide }: Props) {
  const [example, setExample] = useState<string | null>(null)
  const last = index === total - 1
  const close = (
    <button className="hint-close" onClick={onClose} aria-label="Close hint">
      ×
    </button>
  )
  if (status !== 'open' || !stage)
    return (
      <section className="hint-panel" aria-label="Hint" aria-live="polite">
        <header>
          <h2>{CLOSED[status === 'open' ? 'none' : status][0]}</h2>
          {close}
        </header>
        <p>{CLOSED[status === 'open' ? 'none' : status][1]}</p>
        <div className="hint-actions">
          <button className="hint-btn link" onClick={onGuide}>
            All rules
          </button>
          {status === 'done' && (
            <button className="hint-btn primary" onClick={onAnother}>
              Next hint
            </button>
          )}
        </div>
      </section>
    )
  const showing = example === stage.ruleId && stage.ruleId
  return (
    <section className="hint-panel" aria-label="Hint" aria-live="polite">
      <header>
        <h2>{stage.title}</h2>
        <span className="hint-count">
          {index + 1}/{total}
        </span>
        {close}
      </header>
      <div className="hint-body">
        {stage.text.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
        {showing && (
          <div ref={(el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}>
            <RuleExample ruleId={showing} />
          </div>
        )}
      </div>
      <div className="hint-actions">
        {index > 0 && (
          <button className="hint-btn" onClick={onBack}>
            Back
          </button>
        )}
        {stage.ruleId && (
          <button className="hint-btn link" onClick={() => setExample(showing ? null : stage.ruleId!)} aria-pressed={!!showing}>
            {showing ? 'Hide example' : 'Example'}
          </button>
        )}
        {stage.ruleId && <WhyButton key={stage.ruleId} ruleId={stage.ruleId} className="hint-btn link" />}
        <span className="hint-gap" />
        {last ? (
          <button className="hint-btn primary" onClick={onApply}>
            Apply
          </button>
        ) : (
          <button className="hint-btn primary" onClick={onNext}>
            {index === 0 ? 'Show me' : 'Next'}
          </button>
        )}
      </div>
    </section>
  )
}
