// Meander: one wandering line through a shape, quilting style (light, soft, few stitches).
//
// The shape is covered with cells `scale` apart. A random spanning tree joins the cells (a maze, grown by a
// seeded depth-first walk, so the same seed gives the same line). The line is the walk round the tree's walls: the
// edge of the tree drawn half a cell thick, traced as one closed loop (a tree's outline is a single loop), then
// rounded off so it reads as one flowing curve. Each part of the shape that the cells reach on their own gets its
// own loop.
//
// Units 0.1 mm. Method: the common maze-walk meander (stipple) construction, written for this project.

import { inside, edgeDistance, bounds } from "../geom.js";
import { isoRings } from "./isolines.js";

export const MEANDER_DEFAULTS = { scale: 30, length: 18, seed: 1, margin: 0.35 };

/** A small seeded random number generator (mulberry32). */
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Closed meander loops (rings, 0.1 mm) for a shape. */
export function meanderLoops(shape, opts = {}) {
  const o = { ...MEANDER_DEFAULTS, ...opts };
  const s = Math.max(10, o.scale);
  const [a, b, c, d] = bounds(shape.flat());
  const nx = Math.max(1, Math.floor((c - a) / s)), ny = Math.max(1, Math.floor((d - b) / s));
  const ox = a + ((c - a) - nx * s) / 2 + s / 2, oy = b + ((d - b) - ny * s) / 2 + s / 2;
  const centre = (i, j) => [ox + i * s, oy + j * s];
  // the cells the line may visit: inside, and clear of the edge
  const ok = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = centre(i, j);
    if (inside(shape, p) && edgeDistance(shape, p) >= s * o.margin) ok[j * nx + i] = 1;
  }
  // a fine grid twice as dense: a cell is (2i, 2j); a passage between two cells is the fine cell between them
  const fx = nx * 2 + 1, fy = ny * 2 + 1;
  const v = new Float32Array((fx + 2) * (fy + 2)).fill(-1);
  const mark = (i, j) => { v[(j + 1) * (fx + 2) + (i + 1)] = 1; };
  const seen = new Uint8Array(nx * ny), rand = rng(o.seed);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let start = 0; start < nx * ny; start++) {
    if (!ok[start] || seen[start]) continue;
    // grow a maze from here (iterative depth-first walk, random turns)
    const stack = [start];
    seen[start] = 1;
    mark((start % nx) * 2, Math.floor(start / nx) * 2);
    while (stack.length) {
      const cur = stack[stack.length - 1], ci = cur % nx, cj = Math.floor(cur / nx);
      const opts2 = dirs.map(([dx, dy]) => [ci + dx, cj + dy]).filter(([i, j]) => i >= 0 && j >= 0 && i < nx && j < ny && ok[j * nx + i] && !seen[j * nx + i]);
      if (!opts2.length) { stack.pop(); continue; }
      const [ni, nj] = opts2[Math.floor(rand() * opts2.length)];
      seen[nj * nx + ni] = 1;
      mark(ni * 2, nj * 2);
      mark(ci + ni, cj + nj); // the passage between (fine coordinates: the midpoint)
      stack.push(nj * nx + ni);
    }
  }
  // the outline of the drawn maze: the iso-line at 0 of +1 (maze) / -1 (not), on the fine grid
  const h = s / 2;
  const g = { x0: ox - h, y0: oy - h, h, nx: fx + 2, ny: fy + 2, v };
  // a gentle wave over the whole drawing (smooth, about four cells long), so the grid's straight corridors bend
  // like a hand-drawn meander; neighbouring paths move together and never cross
  const waves = [0, 1, 2].map(() => ({ ax: rand() * 2 * Math.PI, ay: rand() * 2 * Math.PI, kx: (0.6 + rand() * 0.6) / (4 * s), ky: (0.6 + rand() * 0.6) / (4 * s) }));
  const bend = (p) => {
    let dx = 0, dy = 0;
    for (const w of waves) { dx += Math.sin(p[1] * w.ky * 2 * Math.PI + w.ax); dy += Math.sin(p[0] * w.kx * 2 * Math.PI + w.ay); }
    return [p[0] + (dx / 3) * s * 0.18, p[1] + (dy / 3) * s * 0.18];
  };
  return isoRings(g, 0).map((r) => roundOff(roundOff(r, 2).map(bend), 2)).filter((r) => r.length > 4).filter((r) => r.every((p) => inside(shape, p)));
}

/** Corner cutting (Chaikin), `n` times: the maze's square turns become a flowing curve. */
function roundOff(ring, n) {
  let r = ring;
  for (let k = 0; k < n; k++) {
    const out = [];
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      out.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
    }
    r = out;
  }
  return r;
}
