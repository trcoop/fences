import { useId } from 'react'

/** One rounded outline around a group of neighbouring dots (board units). */
export function SectionOutline({ w, dots }: { w: number; dots: number[] }) {
  const id = useId()
  const xy = (d: number) => [d % (w + 1), Math.floor(d / (w + 1))]
  const has = new Set(dots)
  let path = ''
  for (const d of dots) {
    const [x, y] = xy(d)
    path += `M${x} ${y}h0`
    if (x < w && has.has(d + 1)) path += `M${x} ${y}h1`
    if (has.has(d + w + 1)) path += `M${x} ${y}v1`
    // Fill the middle of a full square of dots.
    if (x < w && has.has(d + 1) && has.has(d + w + 1) && has.has(d + w + 2)) path += `M${x + 0.3} ${y + 0.5}h0.4`
  }
  const box = { x: -1, y: -1, width: w + 3, height: 100 }
  return (
    <g className="hint-section">
      <mask id={id} maskUnits="userSpaceOnUse" {...box}>
        <path d={path} className="section-outer" />
        <path d={path} className="section-inner" />
      </mask>
      <path d={path} className="section-fill" />
      <rect {...box} mask={`url(#${id})`} className="section-line" />
    </g>
  )
}
