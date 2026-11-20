// A design as objects (fill, satin, run), in sewing order, compiled to a machine design (Pattern).
//
// Each object is one thread colour. Every object is first broken into pieces that can be sewn in more than one
// order or direction: a fill into parts (islands), each with edge walks, underlay row sections and top row
// sections; a satin or a run into one piece that can start at either end. The ground every piece will cover is
// put on a grid (route.js). Then the pieces are sewn: within each group the next piece is chosen so that the
// needle can travel to it hidden under stitching still to come; for small groups every first piece is tried and
// the order with fewest cuts kept. Where no hidden way exists the needle ties off, cuts and jumps. Hidden travel
// inside one object may be long (its own rows cover it); between objects it is limited to `maxTravel`.
// A colour change comes between objects of different colours. Lock stitches (tiny back-and-forth) go after
// each start from a jump and before each cut.
//
// Section ordering follows the aim of ZigZag's section_order (zigzag.diy, Apache-2.0): fewest cuts first.

import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "./pattern.js";
import { dist, lerp, bounds } from "./geom.js";
import { Zone, ROUTE_DEFAULTS } from "./route.js";
import { fillPlan, edgeRun, FILL_DEFAULTS } from "./stitches/fill.js";
import { satin, railsFromCenter } from "./stitches/satin.js";
import { runStitch } from "./stitches/run.js";
import { contourRun, eStitch, manualStitch, CONTOUR_DEFAULTS } from "./stitches/contour.js";
import { contourChains } from "./stitches/isolines.js";
import { meanderLoops, MEANDER_DEFAULTS } from "./stitches/meander.js";

export const COMPILE_DEFAULTS = {
  lock: 6, // lock stitch size, 0.6 mm (over a 0.4-0.5 mm machine minimum, so locks survive it; a shop's own setting)
  lockCount: 2,
  route: true, // false: cut between every piece
  exhaustiveUpTo: 4, // groups with this many pieces or fewer: try every order and direction
  searchUpTo: 6, // groups with this many pieces or fewer: try every first piece
  insideTravel: 3000, // hidden travel within one object, up to 300 mm
  maxSize: 10000, // designs over 1 m on a side are refused
  onCut: null, // optional (info) => void: where each cut is made and why
  bridge: 0, // sew across a gap this short (0.1 mm) with a straight running stitch instead of a cut; 0: never
};

/**
 * @typedef {{type:'fill', shape:Array<Array<[number,number]>>, color:number, options?:object}} FillObject
 * @typedef {{type:'satin', railA?:Array<[number,number]>, railB?:Array<[number,number]>, center?:Array<[number,number]>, width?:number, color:number, options?:object}} SatinObject
 * @typedef {{type:'run', path:Array<[number,number]>, color:number, options?:object}} RunObject
 * Any object may also carry trimAfter (cut when it is done) and stopAfter (cut, then stop the machine), and where it
 * is sewn from and to: start and end ([x, y]: its first stitch is put nearest start, its last nearest end; a closed
 * line starts at the point on it nearest start) and reverse (a line sewn from its drawn end; a closed one the other
 * way round).
 */

const finitePath = (l) => (Array.isArray(l) ? l.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) : []);
const goodPoint = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const isClosed = (l) => l.length > 2 && dist(l[0], l[l.length - 1]) < 0.5;

/** A closed line started at the point on it nearest p (that point added, the old seam kept as a point). */
export function ringFrom(line, p) {
  let best = null;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0, q = [a[0] + t * dx, a[1] + t * dy], d = dist(q, p);
    if (!best || d < best.d) best = { i, q, d };
  }
  if (!best) return line;
  const out = [best.q, ...line.slice(best.i, line.length - 1), ...line.slice(0, best.i), best.q];
  return out.filter((q, k) => !k || dist(q, out[k - 1]) > 1e-9);
}
/**
 * A line as the object asks it sewn: a closed one started nearest `start` and turned round for `reverse`; an open one
 * reversed only when no start or end is set (they choose its direction). fixed: the direction may not be changed.
 */
function orient(line, obj) {
  const start = goodPoint(obj.start) ? obj.start : null, end = goodPoint(obj.end) ? obj.end : null;
  if (line.length < 2) return { line, fixed: false };
  if (isClosed(line)) {
    let l = start ? ringFrom(line, start) : line;
    if (obj.reverse) l = l.slice().reverse();
    return { line: l, fixed: !!(start || obj.reverse) };
  }
  const flip = !!obj.reverse && !start && !end;
  return { line: flip ? line.slice().reverse() : line, fixed: flip };
}

/**
 * An object as groups of pieces, in sewing order. A piece is {variants: [run, ...]} (any variant may be sewn) or
 * {edge} (a ring or line started where it is nearest).
 */
export function plan(obj) {
  if (obj.type === "fill") {
    const o = { ...FILL_DEFAULTS, ...obj.options };
    return fillPlan(obj.shape, o).map((part) => ({
      part,
      groups: [
        part.edges.map((edge) => ({ edge, length: o.underlayLength })),
        part.under.map((r) => ({ variants: [r, r.slice().reverse()] })),
        part.top.map((r) => ({ variants: [r, r.slice().reverse()] })),
      ].filter((g) => g.length),
    }));
  }
  if (obj.type === "satin") {
    let a, b, fixed = false;
    if (obj.center) {
      const w = obj.width;
      if (!Number.isFinite(w)) throw new Error("satin: width must be a number (0.1 mm)");
      const or = orient(finitePath(obj.center), obj), c = or.line;
      fixed = or.fixed;
      if (c.length < 2) return [];
      // Narrower than 0.3 mm is a line, not a column.
      if (Math.abs(w) < 3) { const r = runStitch(c, obj.options); return [{ groups: [[{ variants: fixed ? [r] : twoWays(r) }]] }]; }
      [a, b] = railsFromCenter(c, Math.abs(w));
    } else {
      a = finitePath(obj.railA);
      b = finitePath(obj.railB);
      if (a.length < 2 || b.length < 2) return [];
      if (obj.reverse && !goodPoint(obj.start) && !goodPoint(obj.end)) { a = a.slice().reverse(); b = b.slice().reverse(); fixed = true; }
    }
    // Reversed, the column is sewn from its far end: rails reversed, so underlay still goes first.
    const so = { ...obj.options, ...(obj.center ? { width: Math.abs(obj.width) } : {}) };
    const fwd = satin(a, b, so), back = satin(a.slice().reverse(), b.slice().reverse(), so);
    return fwd.length > 1 ? [{ groups: [[{ variants: fixed ? [fwd] : [fwd, back] }]] }] : [];
  }
  if (obj.type === "run") {
    const { line: path, fixed } = orient(finitePath(obj.path), obj);
    if (path.length < 2) return [];
    const r = runStitch(path, obj.options);
    return r.length > 1 ? [{ groups: [[{ variants: fixed ? [r] : twoWays(r) }]] }] : [];
  }
  if (obj.type === "contour") {
    const o = { ...CONTOUR_DEFAULTS, ...obj.options };
    // rings at equal distances from every edge (isolines.js), linked into chains; each chain is one run (a spiral
    // where it can be), and the chains are the pieces the router orders
    const pieces = contourChains(obj.shape, o).map((chain) => contourRun(chain, o.length, runStitch)).filter((r) => r.length > 1).map((r) => ({ variants: twoWays(r) }));
    return pieces.length ? [{ groups: [pieces] }] : [];

  }
  if (obj.type === "meander") {
    const o = { ...MEANDER_DEFAULTS, ...obj.options };
    // each loop starts where the needle is nearest (an edge piece)
    const pieces = meanderLoops(obj.shape, o).map((ring) => ({ edge: { ring }, length: o.length }));
    return pieces.length ? [{ groups: [pieces] }] : [];
  }
  if (obj.type === "estitch") {
    const { line: path, fixed } = orient(finitePath(obj.path), obj);
    if (path.length < 2) return [];
    const r = eStitch(path, obj.options, obj.inward ?? null);
    return r.length > 1 ? [{ groups: [[{ variants: fixed ? [r] : twoWays(r) }]] }] : [];
  }
  if (obj.type === "manual") {
    const { line, fixed } = orient(finitePath(obj.path), obj);
    const r = manualStitch(line);
    return r.length > 1 ? [{ groups: [[{ variants: fixed ? [r] : twoWays(r) }]] }] : [];
  }
  throw new Error(`unknown object type ${obj.type}`);
}
const twoWays = (r) => [r, r.slice().reverse()];

/** Lock stitches at p, going `size` toward q and back, `count` times. */
function lock(p, q, size, count) {
  if (!q) return [];
  const d = dist(p, q);
  if (d < 1e-6) return [];
  const t = lerp(p, q, Math.min(1, size / d));
  const out = [];
  for (let i = 0; i < count; i++) out.push(t, p);
  return out;
}

/** The runs a piece may be sewn as, from `at`. */
function variantsOf(piece, at) {
  if (piece.edge) return [edgeRun(piece.edge, at, piece.length)];
  return piece.variants;
}

/**
 * Orders one group of pieces from `at`. Each step takes, among the nearest few starts, the first one the needle
 * can reach hidden; else the nearest (a cut). For small groups every first choice is tried (on a scratch copy of
 * the zone) and the order with fewest cuts, then shortest travel, is kept.
 * pin: {first?: {i, run}, last?: {i, run}}: pieces that must be sewn first or last (an object's start and end
 * points); with a pin the order is the nearest-first one, without the search.
 * @returns {Array<{run, way}>} way: hidden travel stitches to the run's start, or null for a cut
 */
function orderGroup(group, at, travelling, zone, prints, o, maxTravel, pin = {}) {
  // A route depends only on its ends and on which pieces are already sewn (not their order): cache it.
  const memo = new Map();
  const routeFrom = (sewn, from, to) => {
    const key = `${sewn}|${from[0].toFixed(1)},${from[1].toFixed(1)}|${to[0].toFixed(1)},${to[1].toFixed(1)}`;
    if (!memo.has(key)) memo.set(key, zone.route(from, to, maxTravel));
    return memo.get(key);
  };
  const simulate = (firstIdx, firstVar, pins = {}) => {
    const left = group.map((p, i) => i).filter((i) => i !== pins.last?.i);
    const steps = [];
    let cur = at, cuts = 0, travel = 0, canTravel = travelling, sewn = 0n;
    const take = (i, run) => {
      let way = null;
      if (canTravel && zone) way = routeFrom(sewn, cur, run[0]);
      else if (canTravel && dist(cur, run[0]) < 3) way = [];
      if (canTravel && !way) cuts++;
      if (way) travel += way.reduce((s, q, k) => s + dist(k ? way[k - 1] : cur, q), 0);
      steps.push({ run, way: canTravel ? way : null });
      canTravel = true;
      if (zone) zone.remove(prints[i]);
      sewn |= 1n << BigInt(i);
      const j = left.indexOf(i);
      if (j >= 0) left.splice(j, 1);
      cur = run[run.length - 1];
    };
    if (pins.first) take(pins.first.i, pins.first.run);
    else if (firstIdx != null) take(firstIdx, variantsOf(group[firstIdx], cur)[firstVar]);
    while (left.length) {
      const cands = [];
      for (const i of left) for (const run of variantsOf(group[i], cur)) cands.push({ i, run, d: cur ? dist(cur, run[0]) : 0 });
      cands.sort((x, y) => x.d - y.d);
      let pick = cands[0];
      if (canTravel && zone) {
        for (const c of cands.slice(0, 6)) {
          if (c.d > maxTravel) break;
          if (routeFrom(sewn, cur, c.run[0])) { pick = c; break; }
        }
      }
      take(pick.i, pick.run);
    }
    if (pins.last && pins.last.i !== pins.first?.i) take(pins.last.i, pins.last.run);
    return { steps, cuts, travel };
  };
  if (pin.first || pin.last) return simulate(null, null, pin).steps;
  if (!zone || group.length < 2 || group.length > o.searchUpTo) return simulate(null).steps;
  if (group.length <= o.exhaustiveUpTo) {
    // Every order and direction (n! 2^n, at most 384 for 4 pieces), depth first, pruned by the best so far.
    const saved = zone.count.slice();
    let best = null;
    const walk = (cur, canTravel, left, steps, cuts, travel, sewn = 0n) => {
      if (best && (cuts > best.cuts || (cuts === best.cuts && travel >= best.travel))) return;
      if (!left.length) { best = { steps: steps.slice(), cuts, travel }; return; }
      for (const i of left) {
        for (const run of variantsOf(group[i], cur)) {
          let way = null;
          if (canTravel) way = routeFrom(sewn, cur, run[0]);
          const c = canTravel && !way ? 1 : 0;
          const t = way ? way.reduce((sum, q, k) => sum + dist(k ? way[k - 1] : cur, q), 0) : 0;
          const before = zone.count.slice();
          zone.remove(prints[i]);
          steps.push({ run, way: canTravel ? way : null, i });
          walk(run[run.length - 1], true, left.filter((j) => j !== i), steps, cuts + c, travel + t, sewn | (1n << BigInt(i)));
          steps.pop();
          zone.count.set(before);
        }
      }
    };
    walk(at, travelling, group.map((_, i) => i), [], 0, 0);
    zone.count.set(saved);
    for (const st of best.steps) zone.remove(prints[st.i]); // the grid now matches what is sewn
    return best.steps;
  }
  // Try every first piece and direction on a scratch copy of the zone; keep the best.
  const saved = zone.count.slice();
  let best = null;
  group.forEach((piece, i) => {
    variantsOf(piece, at).forEach((_, v) => {
      zone.count.set(saved);
      const r = simulate(i, v);
      if (!best || r.cuts < best.cuts || (r.cuts === best.cuts && r.travel < best.travel)) best = { i, v, cuts: r.cuts, travel: r.travel };
    });
  });
  zone.count.set(saved);
  return simulate(best.i, best.v).steps;
}

/** The part whose last group can end nearest p. */
function nearestEnd(parts, p) {
  let best = 0, bd = Infinity;
  parts.forEach((part, k) => {
    for (const pc of part.groups[part.groups.length - 1]) for (const r of variantsOf(pc, p)) { const d = dist(r[r.length - 1], p); if (d < bd) { bd = d; best = k; } }
  });
  return best;
}
/** The pieces of a group to sew first (its start nearest `start`) and last (its end nearest `end`); one piece asked for both goes the way that suits both. */
function pinsFor(g, start, end) {
  const best = (score, at) => {
    let b = null;
    g.forEach((pc, i) => { for (const run of variantsOf(pc, at)) { const d = score(run); if (!b || d < b.d) b = { i, run, d }; } });
    return b;
  };
  if (start && end && g.length === 1) { const b = best((r) => dist(r[0], start) + dist(r[r.length - 1], end), start); return b ? { first: b } : {}; }
  const pin = {};
  if (start) pin.first = best((r) => dist(r[0], start), start) ?? undefined;
  if (end) { const b = best((r) => dist(r[r.length - 1], end), end); if (b && b.i !== pin.first?.i) pin.last = b; }
  return pin;
}

/**
 * @param {Array<FillObject|SatinObject|RunObject>} objects
 * @param {Partial<typeof COMPILE_DEFAULTS> & {route?: boolean|object}} [opts]
 */
export function compile(objects, opts = {}) {
  const o = { ...COMPILE_DEFAULTS, ...opts };
  // The size limit is checked on the drawn geometry first, before any (possibly huge) planning.
  const raw = [];
  for (const obj of objects) {
    const lists = obj.type === "fill" || obj.type === "contour" || obj.type === "meander" ? obj.shape ?? [] : obj.type === "satin" ? [obj.center, obj.railA, obj.railB] : [obj.path];
    for (const l of lists) for (const q of finitePath(l)) raw.push(q);
  }
  if (raw.length) {
    const [a, b, c, d] = bounds(raw);
    if (c - a > o.maxSize || d - b > o.maxSize) throw new Error(`design is ${((c - a) / 10).toFixed(0)} x ${((d - b) / 10).toFixed(0)} mm; the limit is ${o.maxSize / 10} mm`);
  }
  // Pass 1: every object's pieces.
  const items = objects.map((obj) => ({ obj, parts: plan(obj) })).filter((x) => x.parts.length);
  const all = [];
  for (const x of items) for (const part of x.parts) for (const g of part.groups) for (const piece of g) for (const q of variantsOf(piece, null)[0]) all.push(q);
  if (all.length) {
    const [a, b, c, d] = bounds(all);
    if (c - a > o.maxSize || d - b > o.maxSize) throw new Error(`design is ${((c - a) / 10).toFixed(0)} x ${((d - b) / 10).toFixed(0)} mm; the limit is ${o.maxSize / 10} mm`);
  }
  // Pass 2: the ground each piece will cover (running-stitch lines are too thin to hide travel).
  const routeOpts = typeof o.route === "object" ? o.route : {};
  const zone = o.route === false || !all.length ? null : new Zone(bounds(all), routeOpts);
  for (const x of items)
    for (const part of x.parts)
      part.prints = part.groups.map((g) => g.map((piece) => (zone && x.obj.type !== "run" ? zone.footprint(variantsOf(piece, null)[0]) : [])));
  if (zone) for (const x of items) for (const part of x.parts) for (const g of part.prints) for (const fp of g) zone.add(fp);
  // Pass 3: sew.
  const p = new Pattern();
  let colour = null, at = null, last = null, sewing = false;
  const stitchTo = (q) => p.addAbs(STITCH, q[0], q[1]);
  const cut = () => {
    if (!sewing) return;
    for (const q of lock(at, last, o.lock, o.lockCount)) stitchTo(q);
    p.addAbs(TRIM, at[0], at[1]);
    sewing = false;
  };
  let where = {};
  const sew = (run, way) => {
    if (sewing && way) for (const q of way) stitchTo(q);
    else if (sewing && o.bridge > 0 && dist(at, run[0]) <= o.bridge) {
      // a short gap the shop would rather sew across than cut: a straight run, counted in meta.bridged
      for (const q of runStitch([at, run[0]], { length: 25 }).slice(1)) stitchTo(q);
      p.meta.bridged = (p.meta.bridged ?? 0) + 1;
    } else {
      if (sewing && o.onCut) o.onCut({ from: at, to: run[0], ...where });
      cut();
      p.addAbs(JUMP, run[0][0], run[0][1]);
      stitchTo(run[0]);
      for (const q of lock(run[0], run[1], o.lock, o.lockCount)) stitchTo(q);
    }
    for (const q of run.slice(1)) stitchTo(q);
    at = run[run.length - 1];
    last = run[run.length - 2];
    sewing = true;
  };
  const between = ROUTE_DEFAULTS.maxTravel;
  for (const { obj, parts } of items) {
    if (colour !== null && obj.color !== colour) {
      cut();
      p.addAbs(COLOR_CHANGE, at[0], at[1]);
    }
    if (colour === null || obj.color !== colour) {
      p.threads.push({ color: obj.color, description: obj.name });
      colour = obj.color;
    }
    // Parts nearest-first (the first nearest the object's start point, if it has one; the part that can end nearest its
    // end point last); within a part, its groups in order (edge walk, underlay, top).
    const start = goodPoint(obj.start) ? obj.start : null, end = goodPoint(obj.end) ? obj.end : null;
    const left = parts.slice();
    const near = (part, to) => (to ? Math.min(...part.groups.flat().flatMap((pc) => variantsOf(pc, to).map((r) => dist(to, r[0])))) : 0);
    // the part to end in is kept for last, unless it is also the one to start in (the start wins)
    let lastPart = null;
    if (end && left.length > 1) {
      const k = nearestEnd(left, end);
      const startK = start ? left.reduce((b, pt, j) => (near(pt, start) < near(left[b], start) ? j : b), 0) : -1;
      if (k !== startK) lastPart = left.splice(k, 1)[0];
    }
    let firstInObject = true, lastToGo = !!lastPart, objStart = null;
    while (left.length || lastToGo) {
      const to = firstInObject && start ? start : at;
      left.sort((x, y) => near(x, to) - near(y, to));
      let part = left.shift();
      if (!part) { part = lastPart; lastToGo = false; }
      const final = !left.length && !lastToGo;
      part.groups.forEach((g, gi) => {
        const prints = part.prints[gi];
        const maxTravel = firstInObject && gi === 0 ? between : o.insideTravel;
        where = { object: items.findIndex((x) => x.obj === obj), group: ["edge", "underlay", "top"][gi + 3 - part.groups.length] ?? gi };
        const pin = pinsFor(g, firstInObject ? start : null, final && gi === part.groups.length - 1 ? end : null);
        for (const { run, way } of orderGroup(g, at, sewing, zone, prints, o, maxTravel, pin)) { objStart ??= run[0]; sew(run, way); }
        firstInObject = false;
      });
    }
    // where the object's own stitches start and end (not the hidden travel to it; the page marks them)
    if (objStart) (p.meta.objects ??= []).push({ index: obj.index ?? null, first: [objStart[0], objStart[1]], last: [at[0], at[1]] });
    // after the object: a cut, or a stop for the operator (appliqué: lay the fabric, trim it), as the object asks
    if (obj.trimAfter || obj.stopAfter) cut();
    if (obj.stopAfter && at) p.addAbs(STOP, at[0], at[1]);
  }
  cut();
  p.end();
  return p;
}
