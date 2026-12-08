import { edgeMidpoint } from './paths'

export function Ripple({ w, h, edge }: { w: number; h: number; edge: number }) {
  const { x, y } = edgeMidpoint(w, h, edge)
  return <circle className="ripple" cx={x} cy={y} r={0.32} />
}
