// Design-wide tools: the ground each object covers (its footprint, for overlap tests), group colours (fewer thread
// changes without breaking what lies on top of what), and merge threads that look alike.
// Shapes are in the design's 0.1 mm; footprints are polygon-clipping multipolygons (MIT, src/vendor/, see NOTICE).
import polygonClipping from "./vendor/polygon-clipping/polygon-clipping.esm.js";
import { toGeom, simplifyLine } from "./paths.js";
import { redmean } from "./engine/threads.js";

/** About the width a running stitch covers, 0.4 mm. */
export const RUN_WIDTH = 4;

/**
 * A polygon-clipping operation that does not give up: the library can fail to close a ring on nearly touching
 * edges ("Unable to complete output ring"); the same shapes snapped to a coarser grid (0.001, then 0.01, 0.1 mm)
 * go through. Exported for the overlap removal in art.js.
 * @param {"union"|"intersection"|"difference"|"xor"} op
 */
export function clip(op, ...geoms) {
  let err;
  for (const g of [0, 100, 10, 1]) {
    const snapped = g ? geoms.map((mp) => snap(mp, g)) : geoms;
    try { return polygonClipping[op](...snapped); } catch (e) { err = e; }
  }
  throw err;
}
/** A geometry (a polygon or a multipolygon) with every point on a grid of 1/g. */
const snap = (geom, g) => (Array.isArray(geom?.[0]?.[0]?.[0]) ? geom.map((poly) => snap(poly, g)) : geom.map((ring) => ring.map((q) => [Math.round(q[0] * g) / g, Math.round(q[1] * g) / g])));

const finite = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const dedupe = (line) => (line ?? []).filter(finite).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);

/** The band a line covers, w wide (0.1 mm): a box along each segment and an octagon at each point, united. */
export function band(line, w) {
  const h = Math.abs(w) / 2;
  const pts = dedupe(line);
  if (!pts.length || !(h > 0)) return [];
  const L = pts.length > 2 ? simplifyLine(pts, Math.max(0.5, h / 4)) : pts;
  const polys = [];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 1e-6) continue;
    const nx = (-(b[1] - a[1]) / d) * h, ny = ((b[0] - a[0]) / d) * h;
    polys.push([[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]]]);
  }
  for (const p of L) {
    const ring = [];
    for (let k = 0; k < 8; k++) { const t = (k * Math.PI) / 4 + Math.PI / 8; ring.push([p[0] + Math.cos(t) * h, p[1] + Math.sin(t) * h]); }
    ring.push(ring[0]);
    polys.push([ring]);
  }
  return clip("union", ...polys);
}

/** The ground one engine object covers, as a multipolygon. */
export function footprint(o) {
  if (o.type === "fill" || o.type === "contour") return toGeom(o.shape);
  if (o.type === "satin") {
    if (o.center) return band(o.center, Math.max(RUN_WIDTH, Math.abs(o.width ?? 0)));
    const a = dedupe(o.railA), b = dedupe(o.railB);
    if (a.length < 2 || b.length < 2) return [];
    const ring = [...a, ...b.slice().reverse()];
    return clip("union", [[[...ring, ring[0]]]]);
  }
  if (o.type === "estitch") return band(o.path, Math.max(RUN_WIDTH, 2 * (o.options?.width ?? 20)));
  return band(o.path, RUN_WIDTH);
}

/** The ground several engine objects cover (one art object can become several: an outline is a run per ring). */
export function footprintOf(objs) {
  const geoms = objs.map(footprint).filter((g) => g.length);
  if (!geoms.length) return [];
  return geoms.length === 1 ? geoms[0] : clip("union", ...geoms);
}

const ringArea = (r) => { let a = 0; for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(a) / 2; };
/** A multipolygon's area (outlines less holes), in 0.01 mm². */
export const geomArea = (mp) => mp.reduce((t, poly) => t + poly.reduce((s, r, k) => s + (k ? -1 : 1) * ringArea(r), 0), 0);
/** The box of a multipolygon, or null. */
export function geomBox(mp) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const poly of mp) for (const q of poly[0] ?? []) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }
  return a === Infinity ? null : [a, b, c, d];
}
const boxesMeet = (p, q) => !!p && !!q && p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];

/** Two footprints overlap: their boxes meet and they share more than 0.01 mm² (touching edges do not count). */
export function overlaps(A, B, boxA = geomBox(A), boxB = geomBox(B)) {
  if (!boxesMeet(boxA, boxB)) return false;
  return geomArea(clip("intersection", A, B)) > 1;
}

/** The colour changes in a sewing order: each time a colour differs from the one before. */
export const colourChanges = (colors) => colors.reduce((n, c, i) => n + (i && c !== colors[i - 1] ? 1 : 0), 0);

/**
 * Group colours: a new sewing order with fewer thread changes in which every pair of objects that overlap keeps
 * its order, so what lies on top stays on top (an object moves earlier only past objects it does not overlap).
 * Each step sews, among the objects free to go (everything under them sewn), one in the current colour, the
 * earliest first; when none is free, it changes to another colour. Two ways of choosing that colour are tried
 * (the earliest free object's, and the one that frees the longest run), and the order with fewer changes kept.
 * @param {{id: number, color: number, geom?: any[], box?: number[]}[]} items in sewing order
 * @param {(a: object, b: object) => boolean} [meet] whether two items overlap (default: their footprints)
 * @returns {{order: number[], before: number, after: number}}
 */
export function groupColours(items, meet = (a, b) => overlaps(a.geom ?? [], b.geom ?? [], a.box, b.box)) {
  const n = items.length;
  const preds = items.map(() => []);
  for (let j = 0; j < n; j++) for (let i = 0; i < j; i++) if (meet(items[i], items[j])) preds[j].push(i);
  const run = (choose) => {
    const done = new Array(n).fill(false), out = [];
    const free = (j) => !done[j] && preds[j].every((i) => done[i]);
    let cur = null;
    while (out.length < n) {
      let pick = -1;
      for (let j = 0; j < n; j++) if (free(j) && items[j].color === cur) { pick = j; break; }
      if (pick < 0) { cur = choose(done, free); continue; }
      done[pick] = true; out.push(pick);
    }
    return out;
  };
  const earliest = (done, free) => { for (let j = 0; j < n; j++) if (free(j)) return items[j].color; return null; };
  // the colour that, taken now, sews the most objects before it must change again
  const longest = (done, free) => {
    let best = null, bestN = -1;
    const colours = [...new Set(items.filter((_, j) => free(j)).map((x) => x.color))];
    for (const c of colours) {
      const d = done.slice(), ok = (j) => !d[j] && preds[j].every((i) => d[i]);
      let k = 0, more = true;
      while (more) { more = false; for (let j = 0; j < n; j++) if (ok(j) && items[j].color === c) { d[j] = true; k++; more = true; break; } }
      if (k > bestN) { bestN = k; best = c; }
    }
    return best;
  };
  const before = colourChanges(items.map((x) => x.color));
  let best = null;
  for (const choose of [earliest, longest]) {
    const out = run(choose), after = colourChanges(out.map((j) => items[j].color));
    if (!best || after < best.after) best = { out, after };
  }
  if (best.after >= before) return { order: items.map((x) => x.id), before, after: before };
  return { order: best.out.map((j) => items[j].id), before, after: best.after };
}

/**
 * Merge threads that look alike until at most n are left: the two nearest colours (redmean, as the formats' own
 * software matches threads) are joined again and again, the one used less taking the other's colour.
 * @param {{color: number, weight?: number}[]} entries one per object (weight: how much it is used, e.g. its area)
 * @returns {Map<number, number>} each colour that changes, to the colour it becomes
 */
export function mergeThreads(entries, n) {
  const groups = new Map();
  for (const e of entries) { const g = groups.get(e.color) ?? { color: e.color, weight: 0, members: [e.color] }; g.weight += e.weight ?? 1; groups.set(e.color, g); }
  const list = [...groups.values()], target = Math.max(1, Math.floor(n));
  while (list.length > target) {
    let bi = 0, bj = 1, bd = Infinity;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d = redmean(list[i].color, list[j].color); if (d < bd) { bd = d; bi = i; bj = j; } }
    const [keep, gone] = list[bi].weight >= list[bj].weight ? [list[bi], list[bj]] : [list[bj], list[bi]];
    keep.weight += gone.weight; keep.members.push(...gone.members);
    list.splice(list.indexOf(gone), 1);
  }
  const out = new Map();
  for (const g of list) for (const c of g.members) if (c !== g.color) out.set(c, g.color);
  return out;
}

/** Engine objects (from artObjects, in sewing order) as one item per art object: its number, colour and footprint. */
export function designItems(objs) {
  const by = new Map();
  for (const o of objs) { const k = o.index ?? by.size; if (!by.has(k)) by.set(k, { id: k, color: o.color, objs: [] }); by.get(k).objs.push(o); }
  return [...by.values()].map((x) => { const geom = footprintOf(x.objs); return { id: x.id, color: x.color, geom, box: geomBox(geom) }; });
}
