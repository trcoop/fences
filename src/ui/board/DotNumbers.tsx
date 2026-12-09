/** Numbered badges on dots, 1, 2, 3… in the order given, for counting them (board units). */
export function DotNumbers({ w, dots }: { w: number; dots: number[] }) {
  return (
    <g className="dot-numbers">
      {dots.map((d, i) => {
        const x = d % (w + 1), y = Math.floor(d / (w + 1))
        return (
          <g key={d}>
            <circle cx={x} cy={y} r={0.22} />
            <text x={x} y={y} dy="0.35em">
              {i + 1}
            </text>
          </g>
        )
      })}
    </g>
  )
}
