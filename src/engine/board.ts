/**
 * Edge layout: horizontal edges first, row by row (w per row, h+1 rows),
 * then vertical edges row by row (w+1 per row, h rows).
 * Horizontal edge (x,y) joins dots (x,y)-(x+1,y); vertical edge (x,y) joins (x,y)-(x,y+1).
 */
export type Dir = 'h' | 'v'

export function edgeCount(w: number, h: number): number {
  return w * (h + 1) + (w + 1) * h
}

export function edgeIndex(w: number, h: number, dir: Dir, x: number, y: number): number {
  return dir === 'h' ? y * w + x : w * (h + 1) + y * (w + 1) + x
}

/** Dots are numbered row by row, w+1 per row. */
export function dotIndex(w: number, x: number, y: number): number {
  return y * (w + 1) + x
}

export function edgeInfo(w: number, h: number, e: number): { dir: Dir; x: number; y: number } {
  const hCount = w * (h + 1)
  if (e < hCount) return { dir: 'h', x: e % w, y: Math.floor(e / w) }
  const i = e - hCount
  return { dir: 'v', x: i % (w + 1), y: Math.floor(i / (w + 1)) }
}

export function edgeEnds(w: number, h: number, e: number): [[number, number], [number, number]] {
  const { dir, x, y } = edgeInfo(w, h, e)
  return dir === 'h' ? [[x, y], [x + 1, y]] : [[x, y], [x, y + 1]]
}

/** Top, bottom, left, right. */
export function cellEdges(w: number, h: number, x: number, y: number): number[] {
  return [
    edgeIndex(w, h, 'h', x, y),
    edgeIndex(w, h, 'h', x, y + 1),
    edgeIndex(w, h, 'v', x, y),
    edgeIndex(w, h, 'v', x + 1, y),
  ]
}

export function dotEdges(w: number, h: number, x: number, y: number): number[] {
  const out: number[] = []
  if (x > 0) out.push(edgeIndex(w, h, 'h', x - 1, y))
  if (x < w) out.push(edgeIndex(w, h, 'h', x, y))
  if (y > 0) out.push(edgeIndex(w, h, 'v', x, y - 1))
  if (y < h) out.push(edgeIndex(w, h, 'v', x, y))
  return out
}
