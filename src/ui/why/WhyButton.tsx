import { useState } from 'react'
import { WhyDemo } from './WhyDemo'

/** Opens a rule's "Why?" demo. */
export function WhyButton({ ruleId, className = 'link-btn why-btn' }: { ruleId: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        Why?
      </button>
      {open && <WhyDemo ruleId={ruleId} onClose={() => setOpen(false)} />}
    </>
  )
}
