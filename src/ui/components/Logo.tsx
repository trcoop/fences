/** A little closed fence loop on a dot grid. */
export function Logo({ size = 36 }: { size?: number }) {
  const dots = []
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) dots.push(<circle key={`${x}${y}`} cx={4 + x * 8} cy={4 + y * 8} r={1.4} />)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="logo" aria-hidden>
      <rect width={32} height={32} rx={8} className="logo-bg" />
      <g className="logo-dots">{dots}</g>
      <path d="M4 4h16v8h8v16H12v-8H4Z" className="logo-line" />
    </svg>
  )
}
