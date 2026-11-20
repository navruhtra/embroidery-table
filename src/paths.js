// Path tools: unite, minus front and intersect two fills, offset a fill, simplify an outline, and find specks.
// A fill's shape is a list of rings read even-odd (a ring inside another is a hole), in 0.1 mm. The booleans are
// polygon-clipping (MIT, vendored in src/vendor/polygon-clipping, see NOTICE).
import polygonClipping from "./vendor/polygon-clipping/polygon-clipping.esm.js";
import { insetRing, bounds, segDist, inside } from "./engine/geom.js";

const open = (r) => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);
const usable = (shape) => (shape ?? []).map(open).filter((r) => r.length >= 3);
/** A shape read even-odd, as polygon-clipping's multipolygon: each ring xor'd with the rest. */
export function toGeom(shape) {
  const rings = usable(shape);
  if (!rings.length) return [];
  return rings.length === 1 ? [[[...rings[0], rings[0][0]]]] : polygonClipping.xor(...rings.map((r) => [[...r, r[0]]]));
}
/** polygon-clipping's multipolygon as one shape: every outline and hole as a ring, not repeating its first point. */
export const fromGeom = (mp) => mp.flatMap((poly) => poly.map(open)).filter((r) => r.length >= 3);

/**
 * Two fills combined: "unite" (either), "minus" (back less front) or "intersect" (both). [] when nothing is left.
 * @param {"unite"|"minus"|"intersect"} op
 * @param {number[][][]} back the one sewn first
 * @param {number[][][]} front the one sewn after it
 */
export function combine(op, back, front) {
  const a = toGeom(back), b = toGeom(front);
  if (!a.length) return op === "unite" ? fromGeom(b) : [];
  if (!b.length) return op === "intersect" ? [] : fromGeom(a);
  const f = { unite: polygonClipping.union, minus: polygonClipping.difference, intersect: polygonClipping.intersection }[op];
  if (!f) throw new Error(`no path operation ${op}`);
  return fromGeom(f(a, b));
}

/** A fill grown by d (0.1 mm; less than 0 shrinks it), corners mitred; [] when it shrinks away. */
export function offsetShape(shape, d) {
  const rings = usable(shape);
  if (!rings.length || !d) return rings;
  // A ring that closes up (an outline when shrinking, a hole when growing) and whose points come nearer the outline
  // than d has turned over where the shape is too narrow: it is dropped. Rings that open out only cross themselves
  // at concave corners, and the union below tidies that.
  const far = (p) => rings.every((r) => r.every((q, i) => segDist(p, r[(i + r.length - 1) % r.length], q) >= Math.abs(d) * 0.9));
  const hole = (r) => inside(rings.filter((x) => x !== r), r[0]);
  const moved = rings.map((r) => [r, insetRing(r, -d, rings)]).filter(([r, m]) => m && ((d < 0) === hole(r) || m.every(far))).map(([, m]) => m);
  if (!moved.length) return [];
  // tidy the corners that crossed: the moved rings read even-odd, then each outline once
  return fromGeom(polygonClipping.union(toGeom(moved)));
}

/** Douglas-Peucker on an open line: the fewest points within tol of it. */
function dp(line, tol) {
  if (line.length < 3) return line;
  const [a, b] = [line[0], line[line.length - 1]];
  let far = -1, fd = -1;
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    const d = L < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dx * (a[1] - p[1]) - dy * (a[0] - p[0])) / L;
    if (d > fd) { fd = d; far = i; }
  }
  if (fd <= tol) return [a, b];
  return [...dp(line.slice(0, far + 1), tol).slice(0, -1), ...dp(line.slice(far), tol)];
}
/** A closed ring with points dropped that lie within tol (0.1 mm) of the outline; null when too little is left. */
export function simplifyRing(ring, tol = 2) {
  const r = open(ring);
  if (r.length <= 3) return r;
  // split at the point farthest from the first, so the two halves are open lines
  let far = 0, fd = -1;
  r.forEach((p, i) => { const d = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (d > fd) { fd = d; far = i; } });
  const out = [...dp(r.slice(0, far + 1), tol).slice(0, -1), ...dp([...r.slice(far), r[0]], tol).slice(0, -1)];
  return out.length >= 3 ? out : null;
}
/** A line with points dropped within tol (its ends kept). */
export const simplifyLine = (line, tol = 2) => dp(line, tol);

/** Specks: the numbers of objects whose box is smaller than min (0.1 mm) both ways. boxes: [[number, box], ...]. */
export function specks(boxes, min = 10) {
  return boxes.filter(([, b]) => b && b[2] - b[0] < min && b[3] - b[1] < min).map(([i]) => i);
}
/** The box of a shape or a line. */
export const boxOfPoints = (pts) => (pts.length ? bounds(pts) : null);
