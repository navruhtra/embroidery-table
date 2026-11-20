// Running stitch along a path: needle points about every `length` along the path, and always on sharp
// corners (turns over `corner` degrees) so the line keeps its shape. Gentle curves made of many short segments
// are walked by arc length, so they do not turn into many tiny stitches. Triple ("bean") sews each stitch three
// times (forward, back, forward) for a bold line.

import { dist, lerp } from "../geom.js";

export const RUN_DEFAULTS = { length: 25, triple: false, corner: 25 };

function turn(a, b, c) {
  const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
  let d = Math.abs(a2 - a1);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return (d * 180) / Math.PI;
}

/** Splits a path at its sharp corners. */
function pieces(path, corner) {
  const out = [];
  let cur = [path[0]];
  for (let i = 1; i < path.length; i++) {
    if (dist(path[i - 1], path[i]) < 1e-6) continue;
    cur.push(path[i]);
    if (i < path.length - 1 && turn(path[i - 1], path[i], path[i + 1]) > corner) {
      out.push(cur);
      cur = [path[i]];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/**
 * @param {Array<[number,number]>} path open polyline, 0.1 mm
 * @param {Partial<typeof RUN_DEFAULTS>} [o]
 * @returns {Array<[number,number]>} needle points, starting at path[0]
 */
export function runStitch(path, o = {}) {
  const { length: L, triple, corner } = { ...RUN_DEFAULTS, ...o };
  if (path.length === 0) return [];
  const pts = [path[0].slice()];
  for (const piece of pieces(path, corner)) {
    let total = 0;
    for (let i = 1; i < piece.length; i++) total += dist(piece[i - 1], piece[i]);
    const n = Math.max(1, Math.round(total / L));
    const step = total / n;
    let next = step, walked = 0;
    for (let i = 1; i < piece.length; i++) {
      const a = piece[i - 1], b = piece[i], d = dist(a, b);
      while (next <= walked + d + 1e-9 && pts.length < 1e6) {
        pts.push(lerp(a, b, (next - walked) / d));
        next += step;
      }
      walked += d;
    }
    const end = piece[piece.length - 1];
    if (dist(pts[pts.length - 1], end) > 0.5) pts.push(end.slice());
    else pts[pts.length - 1] = end.slice();
  }
  if (!triple) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) out.push(pts[i], pts[i - 1], pts[i]);
  return out;
}
