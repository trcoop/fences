export interface Point {
  x: number
  y: number
}

/** Upper bound on cells one segment may visit, so a bad point can't hang. */
const MAX_STEPS = 10000

/**
 * The cells (row-major) a straight line from `a` to `b` passes through, in
 * order, on a w x h board where one unit is one cell. Consecutive cells share
 * a side, so a quick drag between two pointer samples skips nothing. Cells off
 * the board are left out.
 */
export function cellsAlong(w: number, h: number, a: Point, b: Point): number[] {
  if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) return []
  let x = Math.floor(a.x), y = Math.floor(a.y)
  const ex = Math.floor(b.x), ey = Math.floor(b.y)
  const dx = b.x - a.x, dy = b.y - a.y
  const sx = Math.sign(dx), sy = Math.sign(dy)
  // Distance along the line (0..1) to the next vertical / horizontal grid line, and between them.
  const tdx = sx ? Math.abs(1 / dx) : Infinity
  const tdy = sy ? Math.abs(1 / dy) : Infinity
  let tx = sx > 0 ? (x + 1 - a.x) * tdx : sx < 0 ? (a.x - x) * tdx : Infinity
  let ty = sy > 0 ? (y + 1 - a.y) * tdy : sy < 0 ? (a.y - y) * tdy : Infinity
  const out: number[] = []
  for (let i = 0; i < MAX_STEPS; i++) {
    if (x >= 0 && x < w && y >= 0 && y < h) out.push(y * w + x)
    if (x === ex && y === ey) break
    if (tx < ty) {
      x += sx
      tx += tdx
    } else {
      y += sy
      ty += tdy
    }
  }
  return out
}
