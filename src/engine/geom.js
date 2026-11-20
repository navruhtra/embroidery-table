// Plane geometry for stitch generation. Points are [x, y] in 0.1 mm. A shape is a list of rings (closed
// polylines, first point not repeated): the first ring is the outline, the rest are holes. Even-odd fill.

export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function rotate(p, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}

export function length(line) {
  let n = 0;
  for (let i = 1; i < line.length; i++) n += dist(line[i - 1], line[i]);
  return n;
}

/** Point at arc length s along an open polyline (clamped). */
export function pointAt(line, s) {
  if (s <= 0) return line[0].slice();
  for (let i = 1; i < line.length; i++) {
    const d = dist(line[i - 1], line[i]);
    if (s <= d) return lerp(line[i - 1], line[i], d ? s / d : 0);
    s -= d;
  }
  return line[line.length - 1].slice();
}

/** Signed area (positive = counter-clockwise in y-up; clockwise on screen, y down). */
export function area(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return a / 2;
}

/** Even-odd point in shape (all rings). */
export function inside(shape, p) {
  let c = false;
  for (const ring of shape)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
    }
  return c;
}

/** Distance from p to the nearest edge of any ring. */
export function edgeDistance(shape, p) {
  let best = Infinity;
  for (const ring of shape)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) best = Math.min(best, segDist(p, ring[j], ring[i]));
  return best;
}

export function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** x positions where the horizontal line y crosses the shape's edges, sorted. */
export function scanline(shape, y) {
  const xs = [];
  for (const ring of shape)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j], [x2, y2] = ring[i];
      if (y1 > y !== y2 > y) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
  return xs.sort((a, b) => a - b);
}

export function bounds(points) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of points) {
    if (x < a) a = x;
    if (y < b) b = y;
    if (x > c) c = x;
    if (y > d) d = y;
  }
  return [a, b, c, d];
}

/**
 * A ring moved by d into the material of `shape` (d > 0), each vertex along its corner bisector (miter, capped
 * at 4d). Which side is material is tested at each vertex, so rings of either winding, holes and the lobes of a
 * self-crossing ring all go the right way. Returns null when the moved ring collapses (shape narrower than 2d):
 * it turns over, or loses most of its area.
 */
export function insetRing(ring, d, shape = [ring]) {
  const n = ring.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = ring[(i - 1 + n) % n], c = ring[i], q = ring[(i + 1) % n];
    const n1 = normal(p, c), n2 = normal(c, q);
    let bx = n1[0] + n2[0], by = n1[1] + n2[1];
    const bl = Math.hypot(bx, by);
    if (bl < 1e-9) { bx = n1[0]; by = n1[1]; } else { bx /= bl; by /= bl; }
    const cos = Math.max(0.25, Math.abs(bx * n1[0] + by * n1[1]));
    const m = Math.min(Math.abs(d) / cos, 4 * Math.abs(d));
    // +bisector into the material?
    const probe = Math.min(1, Math.abs(d) / 4);
    const into = inside(shape, [c[0] + bx * probe, c[1] + by * probe]) ? 1 : -1;
    const s = into * Math.sign(d);
    out.push([c[0] + bx * m * s, c[1] + by * m * s]);
  }
  const a0 = area(ring), a1 = area(out);
  if (Math.sign(a0) !== Math.sign(a1) || Math.abs(a1) < Math.abs(a0) * 0.02) return null;
  return out;
}

function normal(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [dy / l, -dx / l];
}

/** Closed ring as an open polyline that returns to its start. */
export const closed = (ring) => [...ring, ring[0]];

/** A ring without repeated points, closing duplicates or straight-through (collinear) vertices; null if it
 *  has fewer than 3 points left or is thinner than 0.1 mm. */
export function cleanRing(ring, eps = 0.5) {
  if (!Array.isArray(ring)) return null;
  let r = ring.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  r = r.filter((p, i) => dist(p, r[(i + 1) % r.length]) > eps);
  for (let changed = true; changed && r.length >= 3; ) {
    changed = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[(i - 1 + r.length) % r.length], b = r[i], c = r[(i + 1) % r.length];
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) <= eps * (dist(a, b) + dist(b, c)) * 0.05) { r.splice(i, 1); changed = true; break; }
    }
  }
  if (r.length < 3) return null;
  // A self-crossing ring can have zero signed area and still cover ground: judge by its box instead.
  const [a, b, c, d] = bounds(r);
  return c - a > 1 && d - b > 1 ? r : null;
}

/**
 * Splits even-odd rings into parts: each outline (even nesting depth) with the rings directly inside it (its
 * holes). An island inside a hole is an outline again, in its own part.
 */
export function shapeParts(rings) {
  // Nesting depth only means something when no rings cross; if any do, the shape stays one part, which the
  // even-odd rows still fill exactly.
  if (ringsCross(rings)) return rings.length ? [rings] : [];
  const depth = rings.map((r, i) => rings.reduce((n, o, j) => (j !== i && inside([o], r[0]) ? n + 1 : n), 0));
  const parts = [];
  rings.forEach((r, i) => {
    if (depth[i] % 2) return;
    const holes = rings.filter((h, j) => depth[j] === depth[i] + 1 && inside([r], h[0]));
    parts.push([r, ...holes]);
  });
  return parts;
}

/** Do any two rings' edges cross? (Box test first.) */
export function ringsCross(rings) {
  const boxes = rings.map((r) => bounds(r));
  for (let i = 0; i < rings.length; i++)
    for (let j = i + 1; j < rings.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) continue;
      const A = rings[i], B = rings[j];
      for (let p = 0; p < A.length; p++) {
        const a1 = A[p], a2 = A[(p + 1) % A.length];
        for (let q = 0; q < B.length; q++) if (segmentsCross(a1, a2, B[q], B[(q + 1) % B.length])) return true;
      }
    }
  return false;
}

function segmentsCross(p1, p2, p3, p4) {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
