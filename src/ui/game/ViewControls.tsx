import type { ReactNode } from 'react'
import { FitIcon, MinusIcon, PlusIcon } from '../components/icons'

interface Props {
  onFit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

function ViewButton({ label, onClick, fineOnly, children }: { label: string; onClick: () => void; fineOnly?: boolean; children: ReactNode }) {
  return (
    <button className={fineOnly ? 'view-btn is-fine' : 'view-btn'} onClick={onClick} aria-label={label} title={label}>
      {children}
    </button>
  )
}

/** Zoom out and in (mouse and trackpad only; touch pinches), and Fit. */
export function ViewControls({ onFit, onZoomIn, onZoomOut }: Props) {
  return (
    <>
      <ViewButton label="Zoom out" onClick={onZoomOut} fineOnly>
        <MinusIcon />
      </ViewButton>
      <ViewButton label="Zoom in" onClick={onZoomIn} fineOnly>
        <PlusIcon />
      </ViewButton>
      <ViewButton label="Fit" onClick={onFit}>
        <FitIcon />
      </ViewButton>
    </>
  )
}
