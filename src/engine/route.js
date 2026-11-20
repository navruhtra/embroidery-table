// Travel the thread can take without being seen, so the machine does not have to cut.
//
// Between two runs of the same thread the needle can sew a path to the next start, if every stitch of that path
// will be covered by stitching still to come (the rest of the fill being sewn, or anything sewn later). That
// ground is kept as a grid of cells counting how many runs still to be sewn cover each cell. A best-first search
// (A*) finds a path across covered cells, preferring cells at least 0.5 mm in from the covered ground's edge so
// a travel stitch does not peek out. The path is straightened where a straight stitch stays on covered ground,
// then sewn as running stitches of at most 3 mm. With no covered way through, or a longer way than `maxTravel`,
// the caller cuts and jumps instead.
//
// The idea follows ZigZag (zigzag.diy, Apache-2.0) route.rs, which keeps hidden travel ground as a grid; the
// code here is written fresh.

import { dist, lerp } from "./geom.js";

export const ROUTE_DEFAULTS = {
  cell: 2.5, // 0.25 mm
  clear: 2, // cells: prefer paths this far in from the covered edge (0.5 mm)
  nearEdge: 4, // cost factor for a step nearer the edge than `clear`
  stitch: 30, // travel stitches up to 3 mm
  maxTravel: 500, // 50 mm: longer ways are cut and jumped instead
  maxExpand: 30000, // cells a search may look at before giving up
  detour: 2.5, // a way may be this many times the straight line (plus 8 mm)
  hopOver: 12, // the way may start by crossing this much just-sewn ground (1.2 mm)
  cover: 2, // a stitch covers this far either side (0.2 mm, half a 0.4 mm row)
};

export class Zone {
  /** @param {[number,number,number,number]} bounds 0.1 mm @param {Partial<typeof ROUTE_DEFAULTS>} [o] */
  constructor(bounds, o = {}) {
    this.o = { ...ROUTE_DEFAULTS, ...o };
    const c = this.o.cell;
    this.x0 = bounds[0] - 4 * c;
    this.y0 = bounds[1] - 4 * c;
    this.w = Math.ceil((bounds[2] - this.x0) / c) + 5;
    this.h = Math.ceil((bounds[3] - this.y0) / c) + 5;
    this.count = new Uint16Array(this.w * this.h);
  }

  cellOf([x, y]) {
    const i = Math.floor((x - this.x0) / this.o.cell), j = Math.floor((y - this.y0) / this.o.cell);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1;
    return j * this.w + i;
  }
  center(k) {
    const c = this.o.cell;
    return [this.x0 + ((k % this.w) + 0.5) * c, this.y0 + (Math.floor(k / this.w) + 0.5) * c];
  }

  /** Cells a run of needle points will cover: within `cover` of each stitch. Each cell once per run. */
  footprint(points) {
    const c = this.o.cell, r = this.o.cover;
    if (!this.mark || this.mark.length !== this.count.length) { this.mark = new Uint32Array(this.count.length); this.gen = 0; }
    const gen = ++this.gen;
    const cells = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const n = Math.max(1, Math.ceil(dist(a, b) / (c / 2)));
      for (let s = 0; s <= n; s++) {
        const x = a[0] + ((b[0] - a[0]) * s) / n, y = a[1] + ((b[1] - a[1]) * s) / n;
        const i0 = Math.max(0, Math.floor((x - r - this.x0) / c)), i1 = Math.min(this.w - 1, Math.floor((x + r - this.x0) / c));
        const j0 = Math.max(0, Math.floor((y - r - this.y0) / c)), j1 = Math.min(this.h - 1, Math.floor((y + r - this.y0) / c));
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const k = j * this.w + ii;
          if (this.mark[k] !== gen) { this.mark[k] = gen; cells.push(k); }
        }
      }
    }
    return cells;
  }
  add(cells) { for (const k of cells) this.count[k]++; }
  remove(cells) { for (const k of cells) if (this.count[k]) this.count[k]--; }

  /** Cells from the covered ground's edge (1 = on the edge), capped at clear+1, in a window. 0 = not covered. */
  clearance(i0, j0, i1, j1) {
    const W = i1 - i0 + 1, H = j1 - j0 + 1, cap = this.o.clear + 1;
    const d = new Uint8Array(W * H);
    const queue = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!this.count[(j + j0) * this.w + i + i0]) continue;
      // A covered cell touching an uncovered one (or the window's border) is on the edge.
      let edge = false;
      for (let dj = -1; dj <= 1 && !edge; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + i0 + di, jj = j + j0 + dj;
        if (ii < 0 || jj < 0 || ii >= this.w || jj >= this.h || !this.count[jj * this.w + ii]) { edge = true; break; }
      }
      if (edge) { d[j * W + i] = 1; queue.push(j * W + i); } else d[j * W + i] = cap;
    }
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q], v = d[k];
      if (v + 1 >= cap) continue;
      const ci = k % W, cj = Math.floor(k / W);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = ci + di, jj = cj + dj;
        if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
        const kk = jj * W + ii;
        if (d[kk] > v + 1) { d[kk] = v + 1; queue.push(kk); }
      }
    }
    return { d, W, H, i0, j0 };
  }

  /**
   * A covered path from `from` to `to`, as needle points (excluding `from`), or null.
   * The two ends may sit just off the covered ground: the start on rows just sewn (up to `hopOver`), the end on
   * row ends carrying pull compensation (1 mm). They snap to the nearest covered cell.
   */
  route(from, to, maxTravel = this.o.maxTravel) {
    const o = { ...this.o, maxTravel };
    if (dist(from, to) < 3) return []; // under 0.3 mm: the next stitch absorbs it
    const straight = dist(from, to);
    if (straight > o.maxTravel) return null;
    // Straight across, if all of it is covered.
    if (this.coveredLine(from, to)) return this.sew([from, to]);
    const a = this.cellOf(from), b = this.cellOf(to);
    if (a < 0 || b < 0) return null;
    // Working arrays over the whole grid, reused between searches: a cell's entries are valid when its stamp is
    // this search's number, so nothing is cleared per search. Clearance is worked out only for cells visited.
    const W = this.w, H = this.h, n = W * H;
    if (!this.seen || this.seen.length !== n) {
      this.seen = new Uint32Array(n);
      this.cost = new Float64Array(n);
      this.came = new Int32Array(n);
      this.clr = new Uint8Array(n);
      this.clrSeen = new Uint32Array(n);
      this.search = 0;
    }
    const id = ++this.search;
    const count = this.count, cap = o.clear + 1;
    const clearOf = (k) => {
      if (this.clrSeen[k] === id) return this.clr[k];
      let v = 0;
      if (count[k]) {
        const ci = k % W, cj = (k - ci) / W;
        v = cap;
        for (let r = 1; r < cap && v === cap; r++)
          for (let dj = -r; dj <= r && v === cap; dj++)
            for (let di = -r; di <= r; di++) {
              if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
              const ii = ci + di, jj = cj + dj;
              if (ii < 0 || jj < 0 || ii >= W || jj >= H || !count[jj * W + ii]) { v = r; break; }
            }
      }
      this.clrSeen[k] = id;
      this.clr[k] = v;
      return v;
    };
    const snap = (k, reach) => {
      if (count[k]) return k;
      const ki = k % W, kj = (k - ki) / W, R = Math.ceil(reach / o.cell);
      let best = -1, bd = Infinity;
      for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
        const ii = ki + di, jj = kj + dj;
        if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
        const kk = jj * W + ii;
        if (count[kk] && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = kk; }
      }
      return best;
    };
    // The needle usually stands on rows it has just sewn: like a short hop, the way may first cross a few of them
    // (up to 1.2 mm, about four rows; ZigZag's FEW_ROWS is 4). The far end snaps within 1 mm.
    const s = snap(a, o.hopOver), g = snap(b, 10);
    if (s < 0 || g < 0) return null;
    // A* over 8 neighbours. Cost: step length, times nearEdge when nearer the edge than `clear`.
    const gi = g % W, gj = (g - gi) / W, si = s % W, sj = (s - si) / W;
    const h = (k) => { const i = k % W; return Math.hypot(i - gi, (k - i) / W - gj); };
    // Detour budget: an ellipse round the two ends, the way at most `detour` x the straight line plus 8 mm, within
    // the travel limit. A failing search stays inside it.
    const straightCells = Math.hypot(gi - si, gj - sj);
    const budget = Math.min(o.maxTravel / o.cell, straightCells * o.detour + 80 / o.cell);
    const heap = new Heap();
    this.seen[s] = id;
    this.cost[s] = 0;
    this.came[s] = -1;
    heap.push(s, h(s));
    let found = false, expanded = 0;
    while (heap.size) {
      const k = heap.pop();
      // A way that needs this many cells looked at is not worth the time: treat it as none (a cut).
      if (++expanded > o.maxExpand) break;
      if (k === g) { found = true; break; }
      const ci = k % W, cj = (k - ci) / W, ck = this.cost[k];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = ci + di, jj = cj + dj;
        if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
        const kk = jj * W + ii;
        if (!count[kk]) continue;
        if (Math.hypot(ii - si, jj - sj) + Math.hypot(ii - gi, jj - gj) > budget) continue;
        const nc = ck + (di && dj ? Math.SQRT2 : 1) * (clearOf(kk) > o.clear ? 1 : o.nearEdge);
        if (this.seen[kk] !== id || nc < this.cost[kk]) {
          this.seen[kk] = id;
          this.cost[kk] = nc;
          this.came[kk] = k;
          heap.push(kk, nc + 2 * h(kk)); // leaning toward the goal (as ZigZag's GREED 2): a good way, found fast
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = g; k !== -1; k = this.came[k]) cells.push(k);
    cells.reverse();
    const toWorld = (k) => this.center(k);
    // Straighten: from each kept point, reach as far along the path as a straight line stays covered.
    const path = [from];
    let at = 0;
    while (at < cells.length - 1) {
      let far = at + 1;
      for (let t = Math.min(cells.length - 1, at + 600); t > at + 1; t--) {
        if (this.coveredLine(toWorld(cells[at]), toWorld(cells[t]))) { far = t; break; }
      }
      path.push(toWorld(cells[far]));
      at = far;
    }
    path.push(to);
    // No tiny stitches: drop turn points within 1 mm of the previous one (never the two ends).
    for (let i = path.length - 2; i >= 1; i--) if (dist(path[i - 1], path[i]) < 10 || dist(path[i], path[i + 1]) < 10) path.splice(i, 1);
    let len = 0;
    for (let i = 1; i < path.length; i++) len += dist(path[i - 1], path[i]);
    if (len > o.maxTravel) return null;
    return this.sew(path);
  }

  /** A path as running stitches of at most `stitch`, excluding its first point. */
  sew(path) {
    const out = [];
    for (let i = 1; i < path.length; i++) {
      const n = Math.max(1, Math.ceil(dist(path[i - 1], path[i]) / this.o.stitch));
      for (let k = 1; k <= n; k++) out.push(lerp(path[i - 1], path[i], k / n));
    }
    return out;
  }

  /** Does every cell along a straight line stay covered? */
  coveredLine(a, b) {
    const n = Math.max(1, Math.ceil(dist(a, b) / (this.o.cell / 2)));
    for (let s = 0; s <= n; s++) {
      const k = this.cellOf(lerp(a, b, s / n));
      if (k < 0 || !this.count[k]) return false;
    }
    return true;
  }
}

/** Binary min-heap of [key, priority]. */
class Heap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k, p = this.p;
    let i = k.length;
    k.push(key);
    p.push(pri);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (p[up] <= p[i]) break;
      [k[up], k[i]] = [k[i], k[up]];
      [p[up], p[i]] = [p[i], p[up]];
      i = up;
    }
  }
  pop() {
    const k = this.k, p = this.p, top = k[0], lk = k.pop(), lp = p.pop();
    if (k.length) {
      k[0] = lk;
      p[0] = lp;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < k.length && p[l] < p[m]) m = l;
        if (r < k.length && p[r] < p[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [p[m], p[i]] = [p[i], p[m]];
        i = m;
      }
    }
    return top;
  }
}
