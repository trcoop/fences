import { memo } from 'react'
import { SHADE_INSIDE, SHADE_OUTSIDE, type Shade } from '../../engine/shading'

/** One path of unit squares for every cell with this shade. */
function cellsPath(w: number, shades: Shade[], which: Shade): string {
  let d = ''
  shades.forEach((s, c) => {
    if (s === which) d += `M${c % w} ${Math.floor(c / w)}h1v1h-1z`
  })
  return d
}

/** The player's inside/outside notes: soft fills under clues and lines. */
export const Shades = memo(function Shades({ w, shades }: { w: number; shades: Shade[] }) {
  const inside = cellsPath(w, shades, SHADE_INSIDE)
  const outside = cellsPath(w, shades, SHADE_OUTSIDE)
  if (!inside && !outside) return null
  return (
    <g className="shades">
      {inside && <path className="shade-in" d={inside} />}
      {outside && <path className="shade-out" d={outside} />}
    </g>
  )
})
