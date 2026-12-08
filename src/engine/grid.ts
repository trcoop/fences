import { cellEdges, dotIndex, edgeCount, edgeEnds, edgeIndex } from './board'

/**
 * Precomputed geometry for fast solving. Missing neighbours (off the board) are -1.
 * Cell corners: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right; opposite corner is 3 - k.
 */
export interface Grid {
  w: number
  h: number
  cells: number
  dots: number
  edges: number
  /** 4 per cell: top, bottom, left, right. */
  cellEdges: Int32Array
  /** 4 per dot (left, right, up, down), -1 where missing. */
  dotEdges: Int32Array
  /** 2 per edge. */
  edgeDots: Int32Array
  /** 2 per edge: the cells on either side (above/below or left/right), -1 for outside. */
  edgeCells: Int32Array
  /** 4 per dot: cells NW, NE, SW, SE, -1 where missing. */
  dotCells: Int32Array
  /** 5 per (cell, corner): dot, the cell's two edges there, then the two other edges at that dot (-1 if missing). */
  corners: Int32Array
}

const cache = new Map<string, Grid>()

export function getGrid(w: number, h: number): Grid {
  const key = `${w}x${h}`
  const hit = cache.get(key)
  if (hit) return hit
  const cells = w * h
  const dots = (w + 1) * (h + 1)
  const edges = edgeCount(w, h)
  const ce = new Int32Array(cells * 4)
  const de = new Int32Array(dots * 4).fill(-1)
  const ed = new Int32Array(edges * 2)
  const ec = new Int32Array(edges * 2).fill(-1)
  const dc = new Int32Array(dots * 4).fill(-1)
  const co = new Int32Array(cells * 20)

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) ce.set(cellEdges(w, h, x, y), (y * w + x) * 4)
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      const d = dotIndex(w, x, y)
      if (x > 0) de[d * 4] = edgeIndex(w, h, 'h', x - 1, y)
      if (x < w) de[d * 4 + 1] = edgeIndex(w, h, 'h', x, y)
      if (y > 0) de[d * 4 + 2] = edgeIndex(w, h, 'v', x, y - 1)
      if (y < h) de[d * 4 + 3] = edgeIndex(w, h, 'v', x, y)
      const cell = (cx: number, cy: number) => (cx >= 0 && cy >= 0 && cx < w && cy < h ? cy * w + cx : -1)
      dc.set([cell(x - 1, y - 1), cell(x, y - 1), cell(x - 1, y), cell(x, y)], d * 4)
    }
  for (let e = 0; e < edges; e++) {
    const [[ax, ay], [bx, by]] = edgeEnds(w, h, e)
    ed[2 * e] = dotIndex(w, ax, ay)
    ed[2 * e + 1] = dotIndex(w, bx, by)
  }
  for (let c = 0; c < cells; c++) {
    const [t, b, l, r] = ce.subarray(c * 4, c * 4 + 4)
    ec[2 * t + 1] = c
    ec[2 * b] = c
    ec[2 * l + 1] = c
    ec[2 * r] = c
    const x = c % w, y = Math.floor(c / w)
    const spec: [number, number, number][] = [
      [dotIndex(w, x, y), t, l],
      [dotIndex(w, x + 1, y), t, r],
      [dotIndex(w, x, y + 1), b, l],
      [dotIndex(w, x + 1, y + 1), b, r],
    ]
    spec.forEach(([d, a, bb], k) => {
      const others = [...de.subarray(d * 4, d * 4 + 4)].filter((e) => e !== a && e !== bb && e >= 0)
      co.set([d, a, bb, others[0] ?? -1, others[1] ?? -1], (c * 4 + k) * 5)
    })
  }
  const g: Grid = { w, h, cells, dots, edges, cellEdges: ce, dotEdges: de, edgeDots: ed, edgeCells: ec, dotCells: dc, corners: co }
  cache.set(key, g)
  return g
}
