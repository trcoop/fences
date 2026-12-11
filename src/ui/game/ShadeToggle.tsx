import { ShadeIcon } from '../components/icons'

interface Props {
  on: boolean
  onToggle: () => void
  /** A soft glow to draw the eye (lessons). */
  glow?: boolean
}

/** Switches taps between marking edges and shading cells inside or outside. */
export function ShadeToggle({ on, onToggle, glow }: Props) {
  const label = on ? 'Shading cells: tap for inside, outside, clear; hold then drag to paint' : 'Shade cells inside or outside'
  return (
    <button className={`view-btn shade-toggle${glow ? ' is-glow' : ''}`} onClick={onToggle} aria-pressed={on} aria-label={label} title={label}>
      <ShadeIcon />
    </button>
  )
}
