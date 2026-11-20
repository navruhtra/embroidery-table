// Satin column: stitches swing from one rail to the other and back, so the thread lies side by side as a smooth
// band. Used for borders, lettering and narrow shapes.
//
// The rails are paired point by point ("synced"): a centre line gives both rails from the same centre points;
// two given rails are paired by walking both together, each point on one with the nearest on the other. Rungs
// are then placed `spacing` apart along whichever rail is longer at that place (the outside of a curve), so the
// stitches stay square to the column round bends. Where the needle points crowd on the inside of a curve, short
// stitches stop part way across (every 2nd most, every 4th less, every 8th goes the whole way), so thread does not
// pile on the inner rail. Corners from a centre line are mitred, so the outer corner is not cut off.
//
// Pull compensation widens each swing at both ends. One underlay goes first, up the column and back:
//   center   a running line up the middle and back (narrow columns)
//   contour  a running line just inside rail A going up, inside rail B coming back
//   zigzag   a sparse zigzag up and another, out of phase, back (wide columns)
//   auto     none under 1.5 mm, center under 4 mm, contour under 7 mm, contour + zigzag above
// A swing longer than `maxStitch` is split by needle points across the column, cycling through three positions.
//
// Short stitches and the 2-4-8 pattern follow ZigZag's satin (zigzag.diy, Apache-2.0, src/stitch/satin.rs).

import { dist, lerp, length } from "../geom.js";
import { runStitch } from "./run.js";

export const SATIN_DEFAULTS = {
  spacing: 4, // 0.4 mm between swings on each rail (narrow columns more open, wide ones a little denser)
  autoSpacing: true,
  pullComp: 2, // 0.2 mm wider at each side
  underlay: "auto",
  underlayInset: 4, // contour and zigzag underlay 0.4 mm inside the rails
  zigzagSpacing: 30,
  maxStitch: 70, // split swings longer than 7 mm
  shortStitches: true,
  width: null, // the column's width when known (from a centre line); else measured
};

/** Rails from a centre line and a width: both from the same centre points, mitred at corners (offset up to 2x). */
export function railsFromCenter(line, width) {
  // Points no further apart than 1 mm, so rails follow curves closely.
  const c = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const d = dist(line[i - 1], line[i]);
    if (d < 1e-6) continue;
    const n = Math.max(1, Math.ceil(d / 10));
    for (let k = 1; k <= n; k++) c.push(lerp(line[i - 1], line[i], k / n));
  }
  const a = [], b = [];
  const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  for (let i = 0; i < c.length; i++) {
    const p = c[i];
    const d1 = i > 0 ? unit([p[0] - c[i - 1][0], p[1] - c[i - 1][1]]) : null;
    const d2 = i < c.length - 1 ? unit([c[i + 1][0] - p[0], c[i + 1][1] - p[1]]) : null;
    const t = unit(d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : d1 ?? d2 ?? [1, 0]);
    const n = [-t[1], t[0]];
    const scale = d1 && d2 ? Math.min(2, 1 / Math.max(0.5, d1[0] * t[0] + d1[1] * t[1])) : 1;
    a.push([p[0] + (n[0] * width * scale) / 2, p[1] + (n[1] * width * scale) / 2]);
    b.push([p[0] - (n[0] * width * scale) / 2, p[1] - (n[1] * width * scale) / 2]);
  }
  return [a, b];
}

function resample(line, step) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const d = dist(line[i - 1], line[i]);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) out.push(lerp(line[i - 1], line[i], k / n));
  }
  return out;
}

/** Two independent rails paired: walk both, each point of the denser rail with the nearest ahead on the other. */
function pairRails(railA, railB) {
  if (railA.length === railB.length) return [railA, railB];
  const A = resample(railA, 5), B = resample(railB, 5);
  const pa = [], pb = [];
  let j = 0;
  for (let i = 0; i < A.length; i++) {
    while (j < B.length - 1 && dist(A[i], B[j + 1]) <= dist(A[i], B[j])) j++;
    pa.push(A[i]);
    pb.push(B[j]);
  }
  // Rail B's tail, if A ran out first.
  for (let k = j + 1; k < B.length; k++) { pa.push(A[A.length - 1]); pb.push(B[k]); }
  return [pa, pb];
}

/** Rungs `spacing` apart along whichever rail is longer at each place. */
function rungs(a, b, spacing) {
  const along = [0];
  for (let i = 1; i < a.length; i++) along.push(along[i - 1] + Math.max(dist(a[i], a[i - 1]), dist(b[i], b[i - 1])));
  const L = along[along.length - 1];
  const n = Math.max(1, Math.round(L / spacing));
  const out = [];
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const u = (L * k) / n;
    while (j < along.length - 1 && along[j] < u) j++;
    const t = (u - along[j - 1]) / (along[j] - along[j - 1] || 1);
    out.push([lerp(a[j - 1], a[j], t), lerp(b[j - 1], b[j], t)]);
  }
  return out;
}

/** Moves both ends of a rung apart (d > 0) or together (d < 0). */
function widen([a, b], d) {
  const l = dist(a, b) || 1;
  const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  return [[a[0] - ux * d, a[1] - uy * d], [b[0] + ux * d, b[1] + uy * d]];
}

function underlayKinds(kind, widthMm) {
  if (kind !== "auto") return kind === "none" ? [] : [].concat(kind);
  if (widthMm < 1.5) return [];
  if (widthMm < 4) return ["center"];
  if (widthMm < 7) return ["contour"];
  return ["contour", "zigzag"];
}

/** Which rungs reach further than rung j where a rail crowds: none for every 8th (it goes to the rail). */
const shortEvery = (j) => [null, 2, 4, 2, 8, 2, 4, 2][j % 8];
/** How far (fraction of the swing) to stop short of a rail whose points are `near` apart, the other's `far`. */
const shortBy = (near, far, every) => (far <= 1e-9 || near >= far / every ? 0 : Math.min(0.5, Math.max(0, (far / every - near) / (far - near))));

/**
 * @param {Array<[number,number]>} railA
 * @param {Array<[number,number]>} railB
 * @param {Partial<typeof SATIN_DEFAULTS>} [opts]
 * @returns {Array<[number,number]>} one run of needle points, underlay first, ending at the column's end
 */
export function satin(railA, railB, opts = {}) {
  const o = { ...SATIN_DEFAULTS, ...opts };
  const [a, b] = pairRails(railA, railB);
  const widths = a.map((p, i) => dist(p, b[i])).sort((x, y) => x - y);
  const widthMm = (o.width ?? widths[Math.floor(widths.length / 2)]) / 10;
  const k = !o.autoSpacing ? 1 : widthMm < 1.5 ? 1.25 : widthMm < 2.5 ? 1.1 : widthMm > 5 ? 0.92 : 1;
  const rs = rungs(a, b, o.spacing * k);
  const pts = [];
  const run = (line) => pts.push(...runStitch(line, { length: 25 }));
  for (const kind of underlayKinds(o.underlay, widthMm)) {
    if (kind === "center") {
      const mid = rs.map(([p, q]) => lerp(p, q, 0.5));
      run(mid);
      run(mid.slice().reverse());
    } else if (kind === "contour") {
      const inner = rs.map((r) => widen(r, -Math.min(o.underlayInset, dist(r[0], r[1]) / 4)));
      run(inner.map((r) => r[0]));
      run(inner.map((r) => r[1]).reverse());
    } else if (kind === "zigzag") {
      const zz = rungs(a, b, o.zigzagSpacing).map((r) => widen(r, -o.underlayInset));
      zz.forEach(([p, q], i) => pts.push(i % 2 ? q : p));
      zz.slice().reverse().forEach(([p, q], i) => pts.push((zz.length - 1 - i) % 2 ? p : q));
    }
  }
  // Top: A0 B0 A1 B1 ..., pulled out, short where a rail crowds.
  const ends = [];
  rs.forEach((r, i) => {
    let [p, q] = widen(r, o.pullComp);
    const every = o.shortStitches && i > 0 ? shortEvery(i) : null;
    if (every) {
      let da = 0, db = 0, n = 0;
      for (let m = Math.max(1, i - 2); m <= Math.min(rs.length - 1, i + 2); m++) {
        da += dist(rs[m][0], rs[m - 1][0]);
        db += dist(rs[m][1], rs[m - 1][1]);
        n++;
      }
      da /= n;
      db /= n;
      const fa = shortBy(da, db, every), fb = shortBy(db, da, every);
      [p, q] = [lerp(p, q, fa), lerp(q, p, fb)];
    }
    ends.push(p, q);
  });
  pts.push(ends[0]);
  const phase = [0, 1 / 3, -1 / 3];
  for (let i = 1; i < ends.length; i++) {
    const p = ends[i - 1], q = ends[i];
    const w = dist(p, q);
    const n = w > o.maxStitch ? Math.ceil(w / o.maxStitch) : 1;
    for (let m = 1; m <= n; m++) {
      const shift = n > 1 && m < n ? (phase[i % 3] * 0.5) / n : 0;
      pts.push(lerp(p, q, m / n + shift));
    }
  }
  return dedupe(splitLong(pts, o.maxStitch));
}

/** Underlay zigzags on wide columns can exceed maxStitch too: split any long step evenly. */
function splitLong(pts, max) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    const n = d > max ? Math.ceil(d / max) : 1;
    for (let k = 1; k <= n; k++) out.push(lerp(pts[i - 1], pts[i], k / n));
  }
  return out;
}

function dedupe(pts) {
  const out = [];
  for (const p of pts) if (!out.length || dist(out[out.length - 1], p) > 0.3) out.push(p);
  return out;
}

export { length };
