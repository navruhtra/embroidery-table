// What a shop needs from a design before it quotes or sews it: size, stitches, colours, cuts, how long it runs,
// how much thread it uses, and what is likely to go wrong.
//
// Run time is a model: stitches at the machine's speed, plus a fixed time per colour change, cut and jump. The
// defaults are parameters, not measurements; a shop sets its own. Thread is the sewn path length (the needle's
// path between penetrations); real use is higher because thread also goes through the fabric and into the
// bobbin side, so `threadFactor` scales it (default 1, i.e. path only).

import { STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "./pattern.js";

export const DEFAULTS = {
  spm: 800, // stitches per minute, flat goods
  changeSeconds: 5, // per colour change (multi-needle automatic change)
  trimSeconds: 3,
  stopSeconds: 30,
  jumpSeconds: 0.075, // one frame move, about one stitch at 800 spm
  threadFactor: 1,
  longStitchMm: 12.1, // longest step a DST record can hold; machines flag longer stitches
  shortStitchMm: 0.3, // shorter steps tend to break or bunch thread
  densityCellMm: 2,
  // Layers of thread at 0.4 mm row spacing over one 2 mm cell. Underlay plus a top layer, and borders over
  // fills, make 2-4 normal; the seven sample designs (all sewable) peak at 3.8-6.0. Model thresholds until
  // checked against sew-outs.
  densityWarn: 5,
  densityHigh: 7,
};

/** Hoops (inside sewing field, mm) common on the machines the formats target. */
export const HOOPS = [
  { id: "brother-4x4", name: "Brother 4x4", w: 100, h: 100 },
  { id: "brother-5x7", name: "Brother 5x7", w: 130, h: 180 },
  { id: "brother-6x10", name: "Brother 6x10", w: 160, h: 260 },
  { id: "janome-sq14", name: "Janome SQ14", w: 140, h: 140 },
  { id: "janome-re20", name: "Janome RE20", w: 170, h: 200 },
  { id: "tajima-cap", name: "Cap (270°)", w: 130, h: 60 },
  { id: "tajima-15", name: "Round 15 cm", w: 150, h: 150, round: true },
];

const mm = (u) => u / 10;

/**
 * @param {import('./pattern.js').Pattern} pattern
 * @param {Partial<typeof DEFAULTS>} [options]
 */
export function analyze(pattern, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const counts = { stitches: 0, jumps: 0, trims: 0, stops: 0, colourChanges: 0 };
  const colours = [{ stitches: 0, pathMm: 0 }];
  let x = 0, y = 0, first = true;
  let long = 0, short = 0, longest = 0;
  const longAt = [];
  const sewn = []; // segments [x0, y0, x1, y1] that put thread on the fabric
  // Measured on whole 0.1 mm, as the machine file will hold them.
  for (const [rx, ry, cmd] of pattern.stitches) {
    const sx = Math.round(rx), sy = Math.round(ry);
    const d = Math.hypot(sx - x, sy - y);
    if (cmd === STITCH) {
      counts.stitches++;
      const c = colours[colours.length - 1];
      c.stitches++;
      if (!first) {
        c.pathMm += mm(d);
        if (mm(d) > o.longStitchMm) { long++; if (longAt.length < 50) longAt.push([mm(sx), mm(sy)]); }
        if (d > 0 && mm(d) < o.shortStitchMm) short++;
        if (d > longest) longest = d;
      }
      if (!first) sewn.push([x, y, sx, sy]);
      first = false;
    } else if (cmd === JUMP) { counts.jumps++; first = true; }
    else if (cmd === TRIM) { counts.trims++; first = true; }
    else if (cmd === STOP) counts.stops++;
    else if (cmd === COLOR_CHANGE) { counts.colourChanges++; colours.push({ stitches: 0, pathMm: 0 }); first = true; }
    x = sx;
    y = sy;
  }
  const threads = pattern.threadsForBlocks();
  colours.forEach((c, i) => {
    c.thread = threads[i];
    c.threadM = Math.round((c.pathMm * o.threadFactor) / 10) / 100;
  });
  const [a, b, c, d] = pattern.sewnBounds();
  const widthMm = mm(c - a), heightMm = mm(d - b);
  const seconds =
    (counts.stitches / o.spm) * 60 +
    counts.colourChanges * o.changeSeconds +
    counts.trims * o.trimSeconds +
    counts.stops * o.stopSeconds +
    counts.jumps * o.jumpSeconds;
  const density = coverageMap(sewn, o.densityCellMm * 10);
  const layers = (lenMm) => layersIn(lenMm, o.densityCellMm);
  let warnCells = 0, highCells = 0, maxCell = 0;
  for (const n of density.cells.values()) {
    const v = layers(n);
    if (v > maxCell) maxCell = v;
    if (v >= o.densityHigh) highCells++;
    else if (v >= o.densityWarn) warnCells++;
  }
  const hoops = HOOPS.map((h) => ({ ...h, fits: fitsHoop(widthMm, heightMm, h) }));
  const checks = [];
  if (long) checks.push({ id: "long-stitches", level: "warn", count: long, text: `${long} stitches longer than ${o.longStitchMm} mm (longest ${mm(longest).toFixed(1)} mm). Machines may split or flag them; they snag.`, at: longAt });
  if (short) checks.push({ id: "short-stitches", level: "warn", count: short, text: `${short} stitches shorter than ${o.shortStitchMm} mm. Very short stitches can break thread or bunch.` });
  if (highCells) checks.push({ id: "density-high", level: "high", count: highCells * o.densityCellMm ** 2, text: `${highCells * o.densityCellMm ** 2} mm² with ${o.densityHigh}+ layers of thread (max ${maxCell.toFixed(1)}). Risk of needle breaks and stiff, puckered fabric.` });
  else if (warnCells) checks.push({ id: "density-warn", level: "warn", count: warnCells * o.densityCellMm ** 2, text: `${warnCells * o.densityCellMm ** 2} mm² with ${o.densityWarn}-${o.densityHigh} layers of thread (max ${maxCell.toFixed(1)}). Dense: check on the fabric.` });
  if (!hoops.some((h) => h.fits)) checks.push({ id: "hoop", level: "high", text: `${widthMm.toFixed(1)} x ${heightMm.toFixed(1)} mm does not fit any listed hoop.` });
  if (counts.stitches === 0) checks.push({ id: "empty", level: "high", text: "No stitches." });
  return {
    counts,
    widthMm: round1(widthMm),
    heightMm: round1(heightMm),
    colours: colours.map((c) => ({ thread: c.thread, stitches: c.stitches, threadM: c.threadM })),
    threadM: round2(colours.reduce((s, c) => s + c.pathMm, 0) * o.threadFactor / 1000),
    runSeconds: Math.round(seconds),
    density: { cellMm: o.densityCellMm, maxLayers: round1(maxCell), warnMm2: warnCells * o.densityCellMm ** 2, highMm2: highCells * o.densityCellMm ** 2 },
    hoops,
    checks,
    options: o,
  };
}

/** Layers of thread in a cell: thread length per mm² of cell, times the 0.4 mm row spacing of one normal fill or satin layer. */
const layersIn = (lenMm, cellMm) => (lenMm / (cellMm * cellMm)) * 0.4;

/**
 * The density map, as analyze counts it: each grid cell's layers of thread (cell i, j covers x from i * cell to
 * (i + 1) * cell, in 0.1 mm), with the warn and high thresholds. For the page's Density view.
 * @param {import('./pattern.js').Pattern} pattern
 * @param {Partial<typeof DEFAULTS>} [options]
 */
export function densityMap(pattern, options = {}) {
  const o = { ...DEFAULTS, ...options }, sewn = [];
  let x = 0, y = 0, first = true;
  for (const [rx, ry, cmd] of pattern.stitches) {
    const sx = Math.round(rx), sy = Math.round(ry);
    if (cmd === STITCH) { if (!first) sewn.push([x, y, sx, sy]); first = false; }
    else if (cmd === JUMP || cmd === TRIM || cmd === COLOR_CHANGE) first = true;
    x = sx; y = sy;
  }
  const map = coverageMap(sewn, o.densityCellMm * 10);
  const cells = [...map.cells].map(([key, len]) => { const [i, j] = key.split(",").map(Number); return { i, j, layers: layersIn(len, o.densityCellMm) }; });
  return { cell: map.cell, warn: o.densityWarn, high: o.densityHigh, cells };
}

/** Sewn thread length (mm) per grid cell (cell size in 0.1 mm), sampled every 0.2 mm along each stitch. */
export function coverageMap(segments, cell) {
  const cells = new Map();
  for (const [x0, y0, x1, y1] of segments) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / 2));
    const piece = len / 10 / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const k = `${Math.floor((x0 + (x1 - x0) * t) / cell)},${Math.floor((y0 + (y1 - y0) * t) / cell)}`;
      cells.set(k, (cells.get(k) ?? 0) + piece);
    }
  }
  return { cell, cells };
}

export function fitsHoop(w, h, hoop) {
  if (hoop.round) return Math.hypot(w, h) <= hoop.w;
  return (w <= hoop.w && h <= hoop.h) || (w <= hoop.h && h <= hoop.w);
}

/** Price per thousand stitches with a minimum, as most shops quote. */
export function quote(stats, { perThousand = 1.0, minimum = 5, perColourChange = 0 } = {}) {
  const v = (stats.counts.stitches / 1000) * perThousand + stats.counts.colourChanges * perColourChange;
  return Math.round(Math.max(minimum, v) * 100) / 100;
}

const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;
