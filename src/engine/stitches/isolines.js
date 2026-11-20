// Rings at equal distances from a shape's edges (outline and holes alike), for contour fill.
//
// The shape is sampled on a grid; each grid point gets its exact distance to the nearest edge (positive inside the
// shape, negative outside). Each level's ring is then traced where that distance equals the level (marching squares,
// ambiguous cells settled by the cell's centre). Rings at one distance from every edge merge and split by
// themselves where an outline and a hole come close, so there are no gaps or wedges between "outline rings" and
// "hole rings". The rings are smoothed a little (the grid leaves small steps) and thinned, then linked level to
// level into chains, each chain sewn as one run.
//
// Units 0.1 mm. Method: textbook (signed distance field and iso-lines), written for this project.

import { segDist, scanline, bounds, dist, area, inside } from "../geom.js";

/** Signed distance on a grid: {x0, y0, h, nx, ny, v: Float32Array}. */
export function distanceGrid(shape, h) {
  const pts = shape.flat();
  const [a, b, c, d] = bounds(pts);
  const x0 = a - 2 * h, y0 = b - 2 * h;
  const nx = Math.ceil((c - a) / h) + 5, ny = Math.ceil((d - b) / h) + 5;
  const v = new Float32Array(nx * ny);
  const edges = [];
  for (const ring of shape) for (let i = 0; i < ring.length; i++) edges.push([ring[i], ring[(i + 1) % ring.length]]);
  // edges bucketed by rows of the grid, so each point checks nearby edges first
  for (let j = 0; j < ny; j++) {
    const y = y0 + j * h, xs = scanline(shape, y);
    let k = 0, ins = false;
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * h;
      while (k < xs.length && xs[k] <= x) { ins = !ins; k++; }
      let m = Infinity;
      for (const [p, q] of edges) {
        // quick reject on the box of the edge
        const dx = Math.max(Math.min(p[0], q[0]) - x, 0, x - Math.max(p[0], q[0])), dy = Math.max(Math.min(p[1], q[1]) - y, 0, y - Math.max(p[1], q[1]));
        if (dx * dx + dy * dy >= m * m) continue;
        const e = segDist([x, y], p, q);
        if (e < m) m = e;
      }
      v[j * nx + i] = ins ? m : -m;
    }
  }
  return { x0, y0, h, nx, ny, v };
}

/** Closed rings where the grid's value equals `level`. */
export function isoRings(g, level) {
  const { x0, y0, h, nx, ny, v } = g;
  const val = (i, j) => v[j * nx + i] - level;
  const pt = new Map(); // edge id -> point
  const edgePoint = (id, i1, j1, i2, j2) => {
    if (!pt.has(id)) {
      const a = val(i1, j1), b = val(i2, j2), t = a / (a - b);
      pt.set(id, [x0 + (i1 + (i2 - i1) * t) * h, y0 + (j1 + (j2 - j1) * t) * h]);
    }
    return id;
  };
  const link = new Map(); // edge id -> [neighbour edge ids]
  const join = (e1, e2) => { (link.get(e1) ?? link.set(e1, []).get(e1)).push(e2); (link.get(e2) ?? link.set(e2, []).get(e2)).push(e1); };
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = val(i, j) > 0, b = val(i + 1, j) > 0, c = val(i + 1, j + 1) > 0, d = val(i, j + 1) > 0;
      const idx = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const T = () => edgePoint(`h${i},${j}`, i, j, i + 1, j), R = () => edgePoint(`v${i + 1},${j}`, i + 1, j, i + 1, j + 1);
      const B = () => edgePoint(`h${i},${j + 1}`, i, j + 1, i + 1, j + 1), L = () => edgePoint(`v${i},${j}`, i, j, i, j + 1);
      const centre = (val(i, j) + val(i + 1, j) + val(i + 1, j + 1) + val(i, j + 1)) / 4 > 0;
      switch (idx) {
        case 1: case 14: join(L(), B()); break;
        case 2: case 13: join(B(), R()); break;
        case 3: case 12: join(L(), R()); break;
        case 4: case 11: join(T(), R()); break;
        case 6: case 9: join(T(), B()); break;
        case 7: case 8: join(L(), T()); break;
        case 5: if (centre) { join(L(), T()); join(B(), R()); } else { join(L(), B()); join(T(), R()); } break;
        case 10: if (centre) { join(L(), B()); join(T(), R()); } else { join(L(), T()); join(B(), R()); } break;
      }
    }
  // walk the links into closed rings
  const seen = new Set(), rings = [];
  for (const start of link.keys()) {
    if (seen.has(start)) continue;
    const ring = [];
    let prev = null, cur = start;
    while (cur != null && !seen.has(cur)) {
      seen.add(cur);
      ring.push(pt.get(cur));
      const next = (link.get(cur) ?? []).find((e) => e !== prev && !seen.has(e));
      prev = cur;
      cur = next ?? null;
    }
    if (ring.length >= 4) rings.push(ring);
  }
  return rings;
}

/** One pass of corner cutting (Chaikin), then drop points that keep the line within `tol` (Douglas-Peucker). */
export function smoothRing(ring, tol) {
  const n = ring.length, s = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n];
    s.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
  }
  const keep = new Uint8Array(s.length);
  const dp = (i, j) => {
    let m = 0, k = -1;
    for (let t = i + 1; t < j; t++) { const e = segDist(s[t], s[i], s[j]); if (e > m) { m = e; k = t; } }
    if (k >= 0 && m > tol) { keep[k] = 1; dp(i, k); dp(k, j); }
  };
  const mid = Math.floor(s.length / 2);
  keep[0] = keep[mid] = 1;
  dp(0, mid); dp(mid, s.length - 1);
  // the stretch from the last point back to the first
  const out = s.filter((_, i) => keep[i] || i === s.length - 1);
  return out.length >= 3 ? out : s;
}

/**
 * Contour chains for a shape: levels spacing/2, 3 spacing/2, ... in from every edge; rings linked level to level
 * where one ring leads to exactly one ring (an outline shrinking, or a hole growing). Each chain is ordered so it
 * runs inward (each ring inside the one before), which a spiral needs.
 */
export function contourChains(shape, o) {
  const [a, b, c, d] = bounds(shape.flat());
  const size = Math.max(c - a, d - b);
  const h = Math.max(1.5, Math.min(o.spacing / 2, size / 400));
  const g = distanceGrid(shape, h);
  let maxD = 0;
  for (const x of g.v) if (x > maxD) maxD = x;
  const levels = [], halves = [];
  const ringsAt = (L) => isoRings(g, L).map((r) => smoothRing(r, Math.min(1, o.spacing / 6))).filter((r) => Math.abs(area(r)) > o.spacing * o.spacing);
  for (let L = o.spacing / 2; L < maxD && levels.length < o.maxRings; L += o.spacing) {
    const rings = ringsAt(L);
    if (!rings.length) break;
    levels.push(rings);
    halves.push(L + o.spacing / 2 < maxD ? ringsAt(L + o.spacing / 2) : []);
  }
  // link ring k to the ring of level k+1 that runs alongside it all the way round (every sampled point of each
  // within two spacings of the other), if that is unique both ways; where a ring splits or merges, chains end
  const far = (r1, r2) => {
    let worst = 0;
    const step = Math.max(1, Math.floor(r1.length / 32));
    for (let i = 0; i < r1.length; i += step) {
      let m = Infinity;
      for (let j = 0; j < r2.length && m > 0; j++) { const e = segDist(r1[i], r2[j], r2[(j + 1) % r2.length]); if (e < m) m = e; }
      if (m > worst) worst = m;
    }
    return worst;
  };
  const next = levels.map(() => new Map());
  for (let k = 0; k + 1 < levels.length; k++) {
    const A = levels[k], B = levels[k + 1], lim = o.spacing * 2.2;
    const best = A.map((r) => { const ok = B.map((q, j) => (far(r, q) <= lim && far(q, r) <= lim ? j : -1)).filter((j) => j >= 0); return ok.length === 1 ? ok[0] : -1; });
    const count = new Map();
    best.forEach((j) => j >= 0 && count.set(j, (count.get(j) ?? 0) + 1));
    best.forEach((j, i) => { if (j >= 0 && count.get(j) === 1) next[k].set(i, j); });
  }
  const used = levels.map((l) => new Uint8Array(l.length));
  const hasPrev = levels.map((l) => new Uint8Array(l.length));
  next.forEach((m, k) => m.forEach((j) => { hasPrev[k + 1][j] = 1; }));
  const chains = [];
  levels.forEach((rings, k) => rings.forEach((_, i) => {
    if (used[k][i] || hasPrev[k][i]) return;
    const chain = [];
    let kk = k, ii = i;
    let lastK = k, lastI = i;
    while (ii != null && ii >= 0 && !used[kk][ii]) { used[kk][ii] = 1; chain.push(levels[kk][ii]); lastK = kk; lastI = ii; ii = next[kk].get(ii); kk++; }
    // Where a chain ends at the middle of a band (rings from both sides meet), the next full ring is gone and up to
    // two spacings of cloth would show: add the ring half a spacing further in, if one runs alongside the last.
    const end = levels[lastK][lastI];
    const half = (halves[lastK] ?? []).filter((q) => far(q, end) <= o.spacing * 1.2);
    // only where nothing carries on: no ring of the next level comes near this one
    const nearest = (r1, r2) => { let m = Infinity; const st = Math.max(1, Math.floor(r1.length / 32)); for (let a = 0; a < r1.length; a += st) for (let b = 0; b < r2.length; b++) m = Math.min(m, segDist(r1[a], r2[b], r2[(b + 1) % r2.length])); return m; };
    const carriesOn = (levels[lastK + 1] ?? []).some((q) => nearest(q, end) <= o.spacing * 1.6);
    if (half.length === 1 && !carriesOn) chain.push(half[0]);
    // a hole's rings grow outward: turn the chain round, so it runs inward too
    if (chain.length > 1 && !inside([chain[0]], chain[1][0])) chain.reverse();
    chains.push(chain);
  }));
  return chains;
}

/**
 * A shape moved inward by d (0.1 mm), as clean rings: the iso-line at distance d from every edge, smoothed. Unlike
 * a per-corner offset it stays even round small curves and corners. [] when the shape is narrower than 2d.
 */
export function insetShape(shape, d) {
  const [a, b, c, e] = bounds(shape.flat());
  const h = Math.max(1, Math.min(d / 2, Math.max(c - a, e - b) / 500));
  return isoRings(distanceGrid(shape, h), d).map((r) => smoothRing(r, Math.min(0.5, d / 8))).filter((r) => Math.abs(area(r)) > d * d);
}
