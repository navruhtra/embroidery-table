// Tatami fill: parallel rows across a shape at an angle, sewn back and forth. Penetrations along each row
// are `length` apart and shift by a third of a stitch from row to row (`stagger`), so they do not line up into
// visible furrows. Concave shapes and holes break rows into pieces; pieces that touch row to row form a
// section, sewn as one back-and-forth run.
//
// The shape is even-odd rings. It is first split into parts (islands): an outline with the holes directly in it
// (an island inside a hole is its own part), and each part is sewn completely before the next.
//
// Per part, underlay first: an edge walk 0.8 mm inside every ring of the part (skipped where the part is too
// narrow for it), then sparse rows at 90° to the top rows. Pull compensation lengthens each top row at both
// ends, because thread tension pulls fill inward. A link from one row to the next must be short and stay inside
// the shape; otherwise the row starts a new section. Where rows are closer than `minStitch`, a turn would be a
// tiny stitch: instead a row's last stitch goes straight to the next row's start, so both rows reach the edge.

import { rotate, scanline, insetRing, closed, bounds, inside, edgeDistance, cleanRing, shapeParts, area, dist } from "../geom.js";
import { runStitch } from "./run.js";

export const FILL_DEFAULTS = {
  angle: 0, // degrees; 0 = rows run along x
  spacing: 4, // 0.4 mm between rows
  length: 30, // 3 mm stitches
  minLength: 8, // shorter end pieces are merged
  minStitch: 0, // if set (e.g. 3 = 0.3 mm), shorter turns are folded into the row's last stitch; off by default, as in ZigZag,
  // because folding leaves thin wedges at the edge of narrow rows
  stagger: 3, // penetrations repeat every 3 rows
  pullComp: 2, // 0.2 mm added at each row end
  underlay: true,
  underlayInset: 8, // edge walk 0.8 mm inside
  underlaySpacing: 30, // underlay rows 3 mm apart
  underlayLength: 30,
  start: null, // where the needle is: parts and sections are taken nearest-first from here
};

/** Row pieces of a shape, rows `spacing` apart, in a frame rotated by -angle. */
function rowPieces(shape, spacing, inset) {
  let y0 = Infinity, y1 = -Infinity;
  for (const r of shape) for (const p of r) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  const rows = [];
  for (let y = y0 + spacing / 2; y < y1; y += spacing) {
    const xs = scanline(shape, y);
    const segs = [];
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = xs[i] - inset, b = xs[i + 1] + inset;
      if (b - a > 1) segs.push([a, b]);
    }
    rows.push({ y, segs });
  }
  return rows;
}

/**
 * Tests for link stitches in the local frame (rows horizontal). A link from p to q is acceptable if it is short
 * enough and its points at 1/4, 1/2 and 3/4 lie on the shape (within `slack` along the row). Each test height's
 * crossings are computed once and cached, so the cost is per row gap, not per link and edge.
 */
function linkTester(shape, maxLink, slack) {
  const cache = new Map();
  const onShape = (x, y) => {
    const key = Math.round(y * 8);
    let xs = cache.get(key);
    if (!xs) cache.set(key, (xs = scanline(shape, y)));
    for (let i = 0; i + 1 < xs.length; i += 2) if (x >= xs[i] - slack && x <= xs[i + 1] + slack) return true;
    return false;
  };
  return (p, q) => {
    if (dist(p, q) > maxLink) return false;
    for (const t of [0.25, 0.5, 0.75]) if (!onShape(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) return false;
    return true;
  };
}

/**
 * Groups row pieces into sections. A piece joins the section whose last piece (previous row) it overlaps, if
 * the link from that row's end to this row's start (same side, rows alternate direction) is acceptable;
 * otherwise it starts a new section.
 */
function sections(rows, linkOk) {
  const done = [];
  let open = [];
  for (const { y, segs } of rows) {
    const next = [];
    const used = new Set();
    for (const seg of segs) {
      let joined = null;
      for (const s of open) {
        if (used.has(s)) continue;
        const last = s.rows[s.rows.length - 1];
        const [a, b] = last.seg;
        if (!(seg[0] < b && seg[1] > a)) continue;
        // After an odd number of rows the run ends on the right (b); the next row starts there.
        const right = s.rows.length % 2 === 1;
        const p = [right ? b : a, last.y], q = [right ? seg[1] : seg[0], y];
        if (!linkOk(p, q)) continue;
        joined = s;
        break;
      }
      if (joined) {
        used.add(joined);
        joined.rows.push({ y, seg });
        next.push(joined);
      } else next.push({ rows: [{ y, seg }] });
    }
    for (const s of open) if (!next.includes(s)) done.push(s);
    open = next;
  }
  done.push(...open);
  return done;
}

/** Needle points across one row, on the staggered grid. */
function rowPoints(seg, y, row, o, reverse) {
  const [a, b] = seg;
  const offset = ((((row % o.stagger) + o.stagger) % o.stagger) / o.stagger) * o.length;
  const xs = [a];
  let x = Math.ceil((a - offset) / o.length) * o.length + offset;
  if (x - a < o.minLength) x += o.length;
  for (; x < b - o.minLength; x += o.length) xs.push(x);
  xs.push(b);
  // End pieces can run past one stitch length (up to length + minLength): split them evenly.
  const even = [xs[0]];
  for (let i = 1; i < xs.length; i++) {
    const gap = xs[i] - xs[i - 1], n = Math.max(1, Math.ceil(gap / o.length - 1e-9));
    for (let k = 1; k <= n; k++) even.push(xs[i - 1] + (gap * k) / n);
  }
  if (reverse) even.reverse();
  return even.map((x) => [x, y]);
}

/**
 * One section as a run in the local frame: rows back and forth. A turn shorter than `minStitch` (dense rows) is
 * not sewn as its own tiny stitch: the row's last stitch goes straight to the next row's start instead.
 */
function sectionRun(s, o) {
  const pts = [];
  s.rows.forEach((r, i) => {
    const row = rowPoints(r.seg, r.y, Math.round(r.y / o.spacing), o, i % 2 === 1);
    // The previous row's last point is dropped (if it has another): its last stitch then ends on this row's true
    // start, one row over, so both rows still reach the edge.
    if (pts.length > 1 && dist(pts[pts.length - 1], row[0]) < o.minStitch) pts.pop();
    pts.push(...row);
  });
  return pts;
}

/** Row sections of one part at an angle, each as a forward run (it may also be sewn exactly reversed). */
function rowRuns(part, ang, o) {
  const local = part.map((ring) => ring.map((p) => rotate(p, -ang)));
  const maxLink = Math.max(o.length, o.spacing * 2.5);
  const slack = Math.max(0, o.pullComp) + 1; // inset rows (negative) get no extra room outside
  return sections(rowPieces(local, o.spacing, o.pullComp), linkTester(local, maxLink, slack))
    .map((s) => sectionRun(s, o).map((p) => rotate(p, ang)))
    .filter((r) => r.length > 1);
}

/** The edge walk of one ring: pieces of the moved ring that stay well inside the part. */
function edgeRings(part, o) {
  const out = [];
  for (const ring of part) {
    const corners = insetRing(ring, o.underlayInset, part);
    if (!corners) continue;
    // Checked every 1 mm, not only at corners: a long side can pass through a hole.
    const moved = [];
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % corners.length], n = Math.max(1, Math.ceil(dist(p, q) / 10));
      for (let k = 0; k < n; k++) moved.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
    });
    const ok = (p) => inside(part, p) && edgeDistance(part, p) >= o.underlayInset * 0.5;
    if (moved.every(ok)) out.push({ ring: moved });
    else {
      // Keep the stretches that stay inside, as open lines.
      const n = moved.length;
      const start = moved.findIndex((p) => !ok(p));
      let cur = [];
      for (let k = 1; k <= n; k++) {
        const p = moved[(start + k) % n];
        if (ok(p)) cur.push(p);
        else { if (cur.length > 1) out.push({ line: cur }); cur = []; }
      }
      if (cur.length > 1) out.push({ line: cur });
    }
  }
  return out.filter((e) => (e.ring ? Math.abs(area(e.ring)) > 100 : runLength(e.line) > 20));
}

const runLength = (l) => l.reduce((s, p, i) => (i ? s + dist(l[i - 1], p) : 0), 0);

/**
 * The fill as parts, each with its pieces still to be ordered: edge walks (rings, start anywhere, or open
 * lines), underlay row sections and top row sections (each sewn forward or exactly reversed).
 * @returns {Array<{shape:Array, edges:Array<{ring?:Array, line?:Array}>, under:Array<Array>, top:Array<Array>}>}
 */
export function fillPlan(shape, opts = {}) {
  const o = { ...FILL_DEFAULTS, ...opts };
  const angle = Number.isFinite(o.angle) ? o.angle % 360 : 0;
  const ang = (angle * Math.PI) / 180;
  const rings = (Array.isArray(shape) ? shape : []).map((r) => cleanRing(r)).filter(Boolean);
  return shapeParts(rings).map((part) => ({
    shape: part,
    edges: o.underlay ? edgeRings(part, o) : [],
    under: o.underlay ? rowRuns(part, ang + Math.PI / 2, { ...o, spacing: o.underlaySpacing, length: o.underlayLength, pullComp: -o.underlayInset, stagger: 1, minStitch: 0 }) : [],
    top: rowRuns(part, ang, o),
  })).filter((p) => p.top.length || p.under.length);
}

/** Running stitches along an edge piece, starting where it is nearest `cursor`. */
export function edgeRun(edge, cursor, length) {
  if (edge.line) {
    const l = cursor && dist(cursor, edge.line[edge.line.length - 1]) < dist(cursor, edge.line[0]) ? edge.line.slice().reverse() : edge.line;
    return runStitch(l, { length });
  }
  const ring = edge.ring;
  let k = 0;
  if (cursor) {
    let bd = Infinity;
    ring.forEach((p, i) => { const d = dist(p, cursor); if (d < bd) { bd = d; k = i; } });
  }
  return runStitch(closed([...ring.slice(k), ...ring.slice(0, k)]), { length });
}

/** Pieces taken nearest-first from cursor; returns runs and the new cursor. */
export function nearestFirst(runs, cursor) {
  const out = [];
  const left = runs.slice();
  while (left.length) {
    let best = null;
    for (const run of left)
      for (const reverse of [false, true]) {
        const p = reverse ? run[run.length - 1] : run[0];
        const d = cursor ? dist(p, cursor) : 0;
        if (!best || d < best.d) best = { run, reverse, d };
      }
    left.splice(left.indexOf(best.run), 1);
    const run = best.reverse ? best.run.slice().reverse() : best.run;
    out.push(run);
    cursor = run[run.length - 1];
  }
  return { runs: out, cursor };
}

/**
 * @param {Array<Array<[number,number]>>} shape even-odd rings, 0.1 mm
 * @param {Partial<typeof FILL_DEFAULTS>} [opts]
 * @returns {Array<Array<[number,number]>>} runs of needle points, in sewing order (nearest-first)
 */
export function tatami(shape, opts = {}) {
  const o = { ...FILL_DEFAULTS, ...opts };
  const runs = [];
  let cursor = o.start ?? null;
  const parts = fillPlan(shape, o);
  while (parts.length) {
    const near = (p) => (cursor ? Math.min(...p.shape[0].map((q) => dist(q, cursor))) : 0);
    parts.sort((a, b) => near(a) - near(b));
    const part = parts.shift();
    const edges = part.edges.slice();
    while (edges.length) {
      edges.sort((a, b) => Math.min(...(a.ring ?? a.line).map((q) => (cursor ? dist(q, cursor) : 0))) - Math.min(...(b.ring ?? b.line).map((q) => (cursor ? dist(q, cursor) : 0))));
      const run = edgeRun(edges.shift(), cursor, o.underlayLength);
      runs.push(run);
      cursor = run[run.length - 1];
    }
    for (const group of [part.under, part.top]) {
      const r = nearestFirst(group, cursor);
      runs.push(...r.runs);
      cursor = r.cursor ?? cursor;
    }
  }
  return runs.filter((r) => r.length > 1);
}

export { bounds };
