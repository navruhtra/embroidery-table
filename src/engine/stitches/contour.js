// More stitch types for the Stitch panel's style menu. Each is a small engine of its own:
//
// Contour fill: rings of running stitch that follow the outline inward, `spacing` apart, until the shape is used up
// (Ink/Stitch and ZigZag call it contour fill; the method, repeated inward offsets, is the textbook one). Each
// part of the shape (island) is done on its own; holes grow outward as the outline shrinks, and the rings stop
// where an outline and a hole would meet.
//
// E-stitch (blanket): a running line with a prong into the shape every `spacing`: along to the prong's foot, out
// `width` and back. On a filled shape the prongs point inward from every ring; on a line they go to one side.
//
// Manual: every point of the path is a needle point, as drawn (no resampling).
//
// Units 0.1 mm.

import { dist, lerp, insetRing, cleanRing, shapeParts, ringsCross, inside, area, edgeDistance } from "../geom.js";

export const CONTOUR_DEFAULTS = { spacing: 4, length: 25, maxRings: 400 };
export const ESTITCH_DEFAULTS = { width: 20, spacing: 25, length: 25, side: 1 };

/**
 * The rings of a contour fill, per part: `outer` (the outline's rings, inward), `holes` (each hole's rings, outward)
 * and `arcs` (open runs filling the band left where an outline met a hole).
 */
export function contourRings(shape, opts = {}) {
  const o = { ...CONTOUR_DEFAULTS, ...opts };
  const rings = (Array.isArray(shape) ? shape : []).map((r) => cleanRing(r)).filter(Boolean);
  const out = [];
  for (const part of shapeParts(rings)) {
    const outer = [], holeRings = part.slice(1).map(() => []), arcsOut = [];
    let cur = part;
    for (let k = 0; k < o.maxRings && cur.length && cur[0]; k++) {
      // the first rings sit half a spacing in, so the edge is not sewn twice
      const step = k === 0 ? o.spacing / 2 : o.spacing;
      const next = cur.map((r) => insetRing(r, step, cur));
      if (!next[0]) break; // the outline is used up
      const kept = [next[0], ...next.slice(1).filter(Boolean)].map((r) => cleanRing(r, 1)).filter(Boolean);
      if (!kept.length || (kept.length > 1 && ringsCross(kept))) break; // an outline met a hole
      // a hole that grew past the outline, came within half a spacing of it, or began to shrink: stop
      if (kept.slice(1).some((h) => !inside([kept[0]], h[0]))) break;
      if (kept.length > 1 && kept.slice(1).some((h) => h.some((v) => edgeDistance([kept[0]], v) < o.spacing * 0.5))) break;
      if (kept.length === cur.length && kept.slice(1).some((h, j) => Math.abs(area(h)) < Math.abs(area(cur[j + 1])))) break;
      outer.push(kept[0]);
      kept.slice(1).forEach((h, j) => holeRings[j]?.push(h));
      cur = kept;
      if (Math.abs(area(kept[0])) < o.spacing * o.spacing) break;
    }
    // Where the outline met a hole, the band between them is still open: keep shrinking the outline alone, and keep
    // the parts of those rings that stay clear of the grown holes (open arcs, sewn as their own pieces).
    const holes = cur.slice(1);
    if (holes.length && cur[0]) {
      let ring = cur[0];
      for (let k = 0; k < o.maxRings; k++) {
        ring = insetRing(ring, o.spacing, [ring]);
        ring = ring && cleanRing(ring, 1);
        if (!ring || Math.abs(area(ring)) < o.spacing * o.spacing) break;
        const arcs = clearArcs(ring, holes, o.spacing * 0.5);
        if (!arcs.length && holes.every((h) => inside([h], ring[0]))) break;
        arcsOut.push(...arcs);
      }
    }
    if (outer.length || arcsOut.length) out.push({ outer, holes: holeRings.filter((h) => h.length), arcs: arcsOut });
  }
  return out;
}

/** The runs of a closed ring that stay outside the holes and at least `margin` from them (densified to 0.5 mm). */
function clearArcs(ring, holes, margin) {
  const pts = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(dist(a, b) / 5));
    for (let j = 0; j < n; j++) pts.push(lerp(a, b, j / n));
  }
  const ok = pts.map((p) => !holes.some((h) => inside([h], p) || edgeDistance([h], p) < margin));
  if (ok.every(Boolean)) return [[...pts, pts[0]]];
  // start just after a gap so arcs do not wrap round the seam
  const s0 = ok.findIndex((v, i) => v && !ok[(i - 1 + ok.length) % ok.length]);
  if (s0 < 0) return [];
  const arcs = [];
  let cur = [];
  for (let k = 0; k < pts.length; k++) {
    const i = (s0 + k) % pts.length;
    if (ok[i]) cur.push(pts[i]);
    else if (cur.length) { if (cur.length > 2) arcs.push(cur); cur = []; }
  }
  if (cur.length > 2) arcs.push(cur);
  return arcs;
}

/** One E-stitch run along a path. `side` +1 or -1 picks the side for an open line; `inwardOf` (a shape) makes the
 *  prongs point into it instead. */
export function eStitch(path, opts = {}, inwardOf = null) {
  const o = { ...ESTITCH_DEFAULTS, ...opts };
  const pts = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) total += dist(path[i - 1], path[i]);
  if (total < 1e-6) return [];
  const n = Math.max(1, Math.round(total / o.spacing)), step = total / n;
  // positions along the path every `step`, and the normal there
  let seg = 0, walked = 0;
  const at = (s) => {
    while (seg < path.length - 2 && walked + dist(path[seg], path[seg + 1]) < s) { walked += dist(path[seg], path[seg + 1]); seg++; }
    const a = path[seg], b = path[seg + 1], d = dist(a, b) || 1;
    const p = lerp(a, b, Math.min(1, Math.max(0, (s - walked) / d)));
    return { p, nx: -(b[1] - a[1]) / d, ny: (b[0] - a[0]) / d };
  };
  // the side, once for the whole line: for a shape, the side its middle (mid-segment of the longest edge) faces in
  let sgn = o.side >= 0 ? 1 : -1;
  if (inwardOf) {
    let best = 0, bi = 0;
    for (let i = 1; i < path.length; i++) { const d = dist(path[i - 1], path[i]); if (d > best) { best = d; bi = i; } }
    const a = path[bi - 1], b = path[bi], m = lerp(a, b, 0.5), nx = -(b[1] - a[1]) / best, ny = (b[0] - a[0]) / best;
    sgn = inside(inwardOf, [m[0] + nx * 2, m[1] + ny * 2]) ? 1 : -1;
  }
  pts.push(path[0].slice());
  // a closed line's last prong would land on its first: skip it
  const closedLine = dist(path[0], path[path.length - 1]) < 1;
  for (let i = 0; i <= n; i++) {
    if (closedLine && i === n) { pts.push(path[path.length - 1].slice()); break; }
    const { p, nx, ny } = at(Math.min(total, i * step));
    if (i > 0) pts.push(p);
    pts.push([p[0] + nx * o.width * sgn, p[1] + ny * o.width * sgn], p.slice());
  }
  return pts;
}

/**
 * A part's rings as one run: each ring sewn round from the point nearest where the last one ended, with a short
 * straight step between rings (they are `spacing` apart), so a contour fill needs no cuts.
 */
export function contourRun(rings, length, runStitch) {
  return noShort(contourRunRaw(rings, length, runStitch), 10);
}

/** Drop needle points closer than `min` to the one before (corners on tight rings), keeping the last point. */
function noShort(run, min) {
  if (run.length < 3) return run;
  const out = [run[0]];
  for (let i = 1; i < run.length - 1; i++) if (dist(out[out.length - 1], run[i]) >= min) out.push(run[i]);
  const last = run[run.length - 1];
  if (dist(out[out.length - 1], last) < min && out.length > 1) out[out.length - 1] = last; else out.push(last);
  return out;
}

function contourRunRaw(rings, length, runStitch) {
  // A part with no holes (one ring per step) is sewn as one spiral: each lap eases from one ring to the next, so
  // there is no seam of steps where the rings join.
  if (rings.length > 2 && rings.every((r) => Math.sign(area(r)) === Math.sign(area(rings[0]))) && nested(rings)) return spiral(rings, length, runStitch);
  let at = null;
  const out = [];
  for (const ring of rings) {
    let k = 0;
    if (at) { let bd = Infinity; ring.forEach((p, i) => { const d = dist(p, at); if (d < bd) { bd = d; k = i; } }); }
    const loop = [...ring.slice(k), ...ring.slice(0, k), ring[k]];
    const run = runStitch(at ? [at, ...loop] : loop, { length: lengthFor(ring, length) });
    out.push(...(out.length ? run.slice(1) : run));
    at = loop[loop.length - 1];
  }
  return out;
}

/** Stitch length for a ring: at most `length`, and short enough that a stitch stays within 0.2 mm of a ring this
 *  round (sagitta s = L^2 / 8r), but not under 1 mm. */
function lengthFor(ring, length) {
  let per = 0;
  for (let i = 0; i < ring.length; i++) per += dist(ring[i], ring[(i + 1) % ring.length]);
  const r = per / (2 * Math.PI);
  return Math.max(10, Math.min(length, Math.sqrt(8 * r * 2)));
}

/** Is each ring inside the one before (a part without holes)? */
const nested = (rings) => rings.every((r, i) => i === 0 || inside([rings[i - 1]], r[0]));

/** n points spaced evenly along a closed ring, starting at the point of the ring nearest `from`. */
function resample(ring, n, from) {
  const loop = [...ring, ring[0]];
  let k = 0, bd = Infinity;
  ring.forEach((p, i) => { const d = dist(p, from); if (d < bd) { bd = d; k = i; } });
  const pts = [...loop.slice(k), ...loop.slice(1, k + 1)];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
  const out = [];
  let seg = 1, walked = 0;
  for (let j = 0; j < n; j++) {
    const s = (j / n) * total;
    while (seg < pts.length - 1 && walked + dist(pts[seg - 1], pts[seg]) < s) { walked += dist(pts[seg - 1], pts[seg]); seg++; }
    const d = dist(pts[seg - 1], pts[seg]) || 1;
    out.push(lerp(pts[seg - 1], pts[seg], Math.min(1, (s - walked) / d)));
  }
  return out;
}

/** Rings (outermost first, nested) as one spiral run inward. */
function spiral(rings, length, runStitch) {
  const out = [];
  const add = (lap, ring) => { const r = runStitch(lap, { length: lengthFor(ring, length) }); out.push(...(out.length ? r.slice(1) : r)); };
  let start = rings[0][0];
  for (let k = 0; k < rings.length; k++) {
    const A = rings[k], B = rings[k + 1];
    let per = 0;
    for (let i = 0; i < A.length; i++) per += dist(A[i], A[(i + 1) % A.length]);
    const n = Math.max(8, Math.ceil(per / 5)); // points every 0.5 mm, then stitched at `length`
    const a = resample(A, n, start);
    if (!B) { add([...a, a[0]], A); break; }
    const b = resample(B, n, a[0]);
    const lap = [];
    for (let j = 0; j <= n; j++) lap.push(j < n ? lerp(a[j], b[j], j / n) : b[0]);
    add(lap, A);
    start = b[0];
  }
  return out;
}

/** Manual stitches: the points as they are, with repeats removed. */
export function manualStitch(path) {
  const out = [];
  for (const p of path) if (!out.length || dist(out[out.length - 1], p) > 0.05) out.push([p[0], p[1]]);
  return out;
}
