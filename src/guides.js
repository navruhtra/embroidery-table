// Smart guides: while an object is moved or resized, its edges and centre snap to the other objects' edges and centres
// and to the design's centre, and the lines it snapped to are drawn. Boxes are [left, top, right, bottom] in 0.1 mm.

/**
 * What can be snapped to: x values (left, centre, right of each box) and y values (top, centre, bottom), each with
 * the extent across it that the guide line should reach; and the design centre, whose guides cross the whole view.
 * @param {number[][]} boxes
 * @param {number[]|null} centre
 */
export function guideTargets(boxes, centre = null) {
  const xs = [], ys = [];
  for (const [a, b, c, d] of boxes) {
    for (const x of [a, (a + c) / 2, c]) xs.push({ v: x, from: b, to: d });
    for (const y of [b, (b + d) / 2, d]) ys.push({ v: y, from: a, to: c });
  }
  if (centre) {
    xs.push({ v: centre[0], from: -Infinity, to: Infinity });
    ys.push({ v: centre[1], from: -Infinity, to: Infinity });
  }
  return { xs, ys };
}

/** The closest target to any of the values, within thr: {delta, at, target}, or null. */
export function nearestGuide(values, targets, thr) {
  let best = null;
  for (const v of values) for (const t of targets) {
    const d = t.v - v;
    if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.delta))) best = { delta: d, at: t.v, target: t };
  }
  return best;
}

/** The guide lines for a box that snapped: {x, from, to} (vertical) and {y, from, to} (horizontal). */
function guidesFor(box, gx, gy) {
  const out = [];
  if (gx) out.push({ x: gx.at, from: Math.min(box[1], gx.target.from), to: Math.max(box[3], gx.target.to) });
  if (gy) out.push({ y: gy.at, from: Math.min(box[0], gy.target.from), to: Math.max(box[2], gy.target.to) });
  return out;
}

/**
 * A box moved by dx, dy, snapped: its left, centre or right to the nearest x target, and its top, centre or bottom
 * to the nearest y target, each within thr. `lock` keeps an axis as it is (a Shift move along the other axis).
 * @returns {{dx: number, dy: number, guides: object[]}}
 */
export function snapMove(box, dx, dy, targets, thr, lock = {}) {
  const [a, b, c, d] = box;
  const gx = lock.x ? null : nearestGuide([a + dx, (a + c) / 2 + dx, c + dx], targets.xs, thr);
  const gy = lock.y ? null : nearestGuide([b + dy, (b + d) / 2 + dy, d + dy], targets.ys, thr);
  dx += gx?.delta ?? 0; dy += gy?.delta ?? 0;
  return { dx, dy, guides: guidesFor([a + dx, b + dy, c + dx, d + dy], gx, gy) };
}

/**
 * A resize about `anchor` by sx, sy, snapped: the side being dragged (edge.x, edge.y: its coordinate before the drag,
 * or null when that axis does not move) lands on the nearest target within thr. With `keep`, both scales stay the
 * same size (a corner keeping proportions), set by whichever axis snapped closer.
 * @returns {{sx: number, sy: number, guides: object[]}}
 */
export function snapScale(box, anchor, sx, sy, edge, targets, thr, keep = false) {
  const moving = (e, i) => e != null && Math.abs(e - anchor[i]) > 1e-6;
  let gx = moving(edge.x, 0) ? nearestGuide([anchor[0] + (edge.x - anchor[0]) * sx], targets.xs, thr) : null;
  let gy = moving(edge.y, 1) ? nearestGuide([anchor[1] + (edge.y - anchor[1]) * sy], targets.ys, thr) : null;
  if (keep && gx && gy) { if (Math.abs(gx.delta) <= Math.abs(gy.delta)) gy = null; else gx = null; }
  let nx = gx ? (gx.at - anchor[0]) / (edge.x - anchor[0]) : sx, ny = gy ? (gy.at - anchor[1]) / (edge.y - anchor[1]) : sy;
  if (keep && gx) ny = Math.sign(sy || 1) * Math.abs(nx);
  if (keep && gy) nx = Math.sign(sx || 1) * Math.abs(ny);
  const X = (x) => anchor[0] + (x - anchor[0]) * nx, Y = (y) => anchor[1] + (y - anchor[1]) * ny;
  const out = [Math.min(X(box[0]), X(box[2])), Math.min(Y(box[1]), Y(box[3])), Math.max(X(box[0]), X(box[2])), Math.max(Y(box[1]), Y(box[3]))];
  return { sx: nx, sy: ny, guides: guidesFor(out, gx, gy) };
}
