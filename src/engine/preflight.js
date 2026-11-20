// Pre-flight: the checks a production shop runs on a machine file before it sews, and a plain verdict.
//
// The checks follow a commercial shop's own list (a Melco Summit shop, ZigZag issue #15, November 2026) and the
// customer-file intake needs from docs/RESEARCH.md: stitches shorter than the machine's minimum or longer than its
// maximum; more jumps after a trim than allowed; a file that does not end on a trim; sewn pieces without lock
// stitches at both ends; very short pieces between trims; too many needle holes in one spot; dense areas; and, for
// a customer's file, its real size, colours, hoop or cap fit and how far it can safely be scaled.
//
// Run it on the file as written (preflightFile), so the checks see what the machine sees (DST's 12.1 mm records,
// trims as jump runs). Positions are reported in mm from the design's top-left, so a viewer can point at them.

import { read } from "./formats/index.js";
import { analyze } from "./stats.js";
import { STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "./pattern.js";
import { bestHoop } from "./machines.js";

export const PREFLIGHT_DEFAULTS = {
  minStitchMm: 0.4, // shorter stitches fault: Melco drops stitches under 0.4 mm (shop report); a profile overrides
  maxStitchMm: 12.1,
  maxJumpsAfterTrim: 2,
  minPieceMm: 2, // a sewn piece between cuts shorter than this is a fault
  holesPerSpot: 12, // penetrations within one 0.5 mm cell
  capHeightMm: 57.15, // 2.25 in, the usual structured-cap limit
  safeScale: 10, // percent: scaling a finished file further than this changes density and pull
  maxListed: 25, // positions listed per fault
};

/**
 * @param {import('./pattern.js').Pattern} pattern
 * @param {Partial<typeof PREFLIGHT_DEFAULTS> & {machine?: object, cap?: boolean, customerFile?: boolean}} [opts]
 * @returns {{verdict: 'ready'|'needs edits'|'re-digitize', faults: Array<{id, level, count?, text, at?}>, facts: object}}
 */
export function preflight(pattern, opts = {}) {
  const m = opts.machine;
  const o = {
    ...PREFLIGHT_DEFAULTS,
    ...(m?.minStitchMm != null ? { minStitchMm: m.minStitchMm } : {}),
    ...(m?.maxStitchMm != null ? { maxStitchMm: m.maxStitchMm } : {}),
    ...(m?.trim?.jumps != null ? { maxJumpsAfterTrim: Math.max(PREFLIGHT_DEFAULTS.maxJumpsAfterTrim, m.trim.jumps) } : {}),
    ...opts,
  };
  const s = pattern.stitches;
  const [x0, y0] = pattern.sewnBounds();
  const at = (p) => [Math.round((p[0] - x0)) / 10, Math.round((p[1] - y0)) / 10];
  const faults = [];
  const add = (id, level, list, text) => {
    if (!list.length) return;
    faults.push({ id, level, count: list.length, text: text(list.length), at: list.slice(0, o.maxListed).map(at) });
  };

  // Stitch lengths.
  const short = [], long = [];
  let prev = null;
  for (const st of s) {
    if (st[2] === STITCH) {
      if (prev) {
        const d = Math.hypot(st[0] - prev[0], st[1] - prev[1]) / 10;
        if (d > 0 && d < o.minStitchMm) short.push(st);
        if (d > o.maxStitchMm) long.push(st);
      }
      prev = st;
    } else if (st[2] !== STOP) prev = st[2] === JUMP ? st : null;
  }
  add("short-stitches", "warn", short, (n) => `${n} stitches shorter than ${o.minStitchMm} mm: they break thread or bunch; the machine may refuse them.`);
  add("long-stitches", "warn", long, (n) => `${n} stitches longer than ${o.maxStitchMm} mm: they snag, and some machines split or reject them.`);

  // Jumps after a trim, and the ending.
  // More jumps after a trim than allowed. A straight long move split into full records (DST holds 12.1 mm per
  // record) is only noted; jumps that wander or stay short are a fault.
  const manyJumps = [], longMoves = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i][2] !== TRIM) continue;
    let j = i + 1;
    while (j < s.length && s[j][2] === JUMP) j++;
    const n = j - i - 1;
    if (n <= o.maxJumpsAfterTrim) continue;
    (straightMove(s, i, j) ? longMoves : manyJumps).push(s[i]);
  }
  add("jumps-after-trim", "warn", manyJumps, (n) => `${n} trim${n > 1 ? "s" : ""} followed by more than ${o.maxJumpsAfterTrim} jumps that are not one straight move: slow, and a machine trimming on jump count may cut again.`);
  add("long-moves", "info", longMoves, (n) => `${n} long move${n > 1 ? "s" : ""} after a trim, split into more than ${o.maxJumpsAfterTrim} jump records (the format's limit per record).`);
  let last = s.length - 1;
  while (last >= 0 && (s[last][2] === END || s[last][2] === JUMP)) last--;
  if (last >= 0 && s[last][2] !== TRIM && s[last][2] !== COLOR_CHANGE) {
    // PES/PEC mark a trim only on a jump, so a closing trim cannot be stored; the machine's own end-of-design
    // behaviour decides (to check on a machine).
    const cannot = ["pes", "pec"].includes(pattern.meta.format);
    faults.push(cannot
      ? { id: "no-final-trim", level: "info", text: "PES cannot store a trim at the very end; the machine's end-of-design cut applies (check it)." }
      : { id: "no-final-trim", level: "warn", text: "The file does not end on a trim: the operator cuts the last thread by hand.", at: [at(s[last])] });
  }

  // Pieces: sewn runs between cuts (trim, colour change, stop, or a jump).
  const pieces = [];
  let cur = [];
  const flush = () => { if (cur.length) pieces.push(cur); cur = []; };
  for (const st of s) {
    if (st[2] === STITCH) cur.push(st);
    else if (st[2] === TRIM || st[2] === COLOR_CHANGE || st[2] === STOP || st[2] === END || st[2] === JUMP) flush();
  }
  flush();
  const unlocked = [], tiny = [];
  for (const piece of pieces) {
    const len = piece.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - piece[i - 1][0], p[1] - piece[i - 1][1]) : 0), 0) / 10;
    if (len < o.minPieceMm) { tiny.push(piece[0]); continue; }
    if (!locked(piece.slice(0, 8)) || !locked(piece.slice(-8))) unlocked.push(piece[0]);
  }
  add("no-locks", "warn", unlocked, (n) => `${n} sewn piece${n > 1 ? "s" : ""} without lock stitches at both ends: they can unravel after the cut.`);
  add("tiny-pieces", "warn", tiny, (n) => `${n} piece${n > 1 ? "s" : ""} shorter than ${o.minPieceMm} mm between cuts: a trim each, and they pull out.`);

  // Needle holes in one spot (0.5 mm cells).
  const cells = new Map();
  for (const st of s) if (st[2] === STITCH) { const k = `${Math.floor(st[0] / 5)},${Math.floor(st[1] / 5)}`; cells.set(k, (cells.get(k) ?? 0) + 1); }
  const hot = [];
  for (const [k, n] of cells) if (n > o.holesPerSpot) { const [i, j] = k.split(",").map(Number); hot.push([i * 5 + 2.5, j * 5 + 2.5, n]); }
  hot.sort((a, b) => b[2] - a[2]);
  add("needle-holes", "warn", hot, (n) => `${n} spot${n > 1 ? "s" : ""} with more than ${o.holesPerSpot} needle holes in 0.5 mm (most: ${hot[0][2]}): the needle cuts the fabric there.`);

  // The report's own checks (density, hoop) and the facts a customer file needs.
  const stats = analyze(pattern);
  for (const c of stats.checks) if (c.id.startsWith("density")) faults.push({ id: c.id, level: c.level === "high" ? "high" : "warn", count: c.count, text: c.text });
  const facts = {
    widthMm: stats.widthMm,
    heightMm: stats.heightMm,
    stitches: stats.counts.stitches,
    colours: stats.colours.length,
    trims: stats.counts.trims,
    colourChanges: stats.counts.colourChanges,
    format: pattern.meta.format ?? null,
    coloursInFile: pattern.threads.length > 0,
    safeScale: { minPct: 100 - o.safeScale, maxPct: 100 + o.safeScale, widthMm: [round1(stats.widthMm * (1 - o.safeScale / 100)), round1(stats.widthMm * (1 + o.safeScale / 100))] },
  };
  if (!facts.coloursInFile) faults.push({ id: "no-colours", level: "info", text: `The file carries no thread colours (${facts.format?.toUpperCase() ?? "this format"}): ask the customer for the colour sequence, or set needles by eye.` });
  if (m) {
    const hoop = bestHoop(m, stats.widthMm, stats.heightMm, !!opts.cap);
    facts.hoop = hoop?.name ?? null;
    if (!hoop) faults.push({ id: "hoop", level: "high", text: `${stats.widthMm} x ${stats.heightMm} mm fits no ${opts.cap ? "cap frame" : "hoop"} listed for ${m.brand} ${m.model}.` });
    if (m.maxStitchesPerFile && stats.counts.stitches > m.maxStitchesPerFile) faults.push({ id: "stitch-limit", level: "high", text: `${stats.counts.stitches} stitches: over the machine's ${m.maxStitchesPerFile} per design.` });
  }
  if (opts.cap) {
    if (stats.heightMm > o.capHeightMm) faults.push({ id: "cap-height", level: "high", text: `${stats.heightMm} mm tall: structured caps usually take ${o.capHeightMm} mm (2.25 in) at most.` });
    const order = capOrder(pieces);
    if (order.upward < 0.6) faults.push({ id: "cap-order", level: "warn", text: `On a cap, sew from the bottom up and from the centre out; ${Math.round(order.upward * 100)}% of moves between pieces go upward or outward. The cap can shift or flag.` });
  }

  // Verdict: high faults or widespread trouble mean re-digitize; any other fault means edits.
  const high = faults.filter((f) => f.level === "high");
  const shortShare = stats.counts.stitches ? short.length / stats.counts.stitches : 0;
  let verdict = "ready";
  if (faults.some((f) => f.level === "warn") || high.length) verdict = "needs edits";
  if (high.some((f) => f.id.startsWith("density") || f.id === "cap-height") || shortShare > 0.05 || long.length > 50) verdict = "re-digitize";
  return { verdict, faults, facts, options: o };
}

/** Pre-flight on file bytes, as the machine will read them. */
export function preflightFile(bytes, filename, opts = {}) {
  return preflight(read(bytes, filename), { customerFile: true, ...opts });
}

/** Do the jumps s[i+1..j-1] after s[i] form one straight move (each record in the same direction)? */
function straightMove(s, i, j) {
  const [ax, ay] = s[i], [bx, by] = s[j - 1], L = Math.hypot(bx - ax, by - ay);
  if (L < 1) return false;
  for (let k = i + 1; k < j - 1; k++) {
    const [px, py] = s[k];
    if (Math.abs((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / L > 3) return false;
  }
  return true;
}

/** A lock: within the first or last few stitches, the needle comes back within 0.3 mm of where it was. */
export function locked(run) {
  for (let i = 0; i < run.length; i++)
    for (let j = i + 2; j < run.length && j <= i + 4; j++)
      if (Math.hypot(run[j][0] - run[i][0], run[j][1] - run[i][1]) < 3) return true;
  return false;
}

/** Share of moves between consecutive pieces that go up (y decreasing) or away from the design's centre line. */
function capOrder(pieces) {
  if (pieces.length < 2) return { upward: 1 };
  const all = pieces.flat();
  const cx = all.reduce((s, p) => s + p[0], 0) / all.length;
  const centre = (pc) => [pc.reduce((s, p) => s + p[0], 0) / pc.length, pc.reduce((s, p) => s + p[1], 0) / pc.length];
  let good = 0;
  for (let i = 1; i < pieces.length; i++) {
    const a = centre(pieces[i - 1]), b = centre(pieces[i]);
    if (b[1] <= a[1] + 20 || Math.abs(b[0] - cx) >= Math.abs(a[0] - cx) - 20) good++;
  }
  return { upward: good / (pieces.length - 1) };
}

const round1 = (v) => Math.round(v * 10) / 10;
