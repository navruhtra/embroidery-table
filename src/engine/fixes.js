// Fixes for a stitch file someone brings (DST, PES and the rest): each takes a Pattern and gives a new one, the
// input unchanged, so a page can keep the old one to undo. They answer the pre-flight's faults (preflight.js):
// short stitches merged, the final trim added, locks added at piece ends; and the shop's everyday edits: a colour
// block deleted, moved earlier or later or given another thread, and the whole design turned 90° or mirrored.
import { Pattern, STITCH, JUMP, TRIM, STOP, END, COLOR_CHANGE } from "./pattern.js";
import { enforceMinStitch } from "./prepare.js";
import { locked, PREFLIGHT_DEFAULTS } from "./preflight.js";

const copy = (s) => [s[0], s[1], s[2]];
/** A new pattern from p's threads and meta and the commands given, ending on one END where the needle is. */
function build(p, stitches, threads = p.threads) {
  const out = new Pattern();
  out.stitches = stitches.filter((s) => s[2] !== END).map(copy);
  const last = out.stitches[out.stitches.length - 1] ?? [0, 0];
  out.stitches.push([last[0], last[1], END]);
  out.threads = threads.map((t) => ({ ...t }));
  out.meta = { ...p.meta };
  return out;
}

/** Stitches shorter than minMm merged (enforceMinStitch). count: needle points dropped. */
export function mergeShort(p, minMm = PREFLIGHT_DEFAULTS.minStitchMm) {
  const r = enforceMinStitch(p, minMm);
  return { pattern: build(p, r.pattern.stitches), count: r.dropped };
}

/** A trim after the last stitch, where the design does not end on one (or on a colour change). count: 0 or 1. */
export function addFinalTrim(p) {
  const s = p.stitches.filter((x) => x[2] !== END).map(copy);
  let last = s.length - 1;
  while (last >= 0 && s[last][2] === JUMP) last--;
  if (last < 0 || s[last][2] === TRIM || s[last][2] === COLOR_CHANGE) return { pattern: build(p, s), count: 0 };
  s.splice(last + 1, 0, [s[last][0], s[last][1], TRIM]);
  return { pattern: build(p, s), count: 1 };
}

/**
 * Lock stitches where a sewn piece (stitches between cuts, colour changes, stops and jumps) has none at its start
 * or its end: the needle goes `size` (0.1 mm) back along the piece and returns, `times` times, as compile.js locks.
 * Pieces shorter than minPieceMm are left (the pre-flight calls them tiny, not unlocked). count: locks added.
 */
export function addLocks(p, { size = 6, times = 2, minPieceMm = PREFLIGHT_DEFAULTS.minPieceMm } = {}) {
  const s = p.stitches.filter((x) => x[2] !== END).map(copy), out = [];
  let count = 0, i = 0;
  const toward = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = d > 0 ? Math.min(1, size / d) : 0; return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)]; };
  const lockAt = (a, b) => { const q = toward(a, b); if (q[0] === a[0] && q[1] === a[1]) return []; const l = []; for (let k = 0; k < times; k++) l.push([q[0], q[1], STITCH], [a[0], a[1], STITCH]); return l; };
  while (i < s.length) {
    if (s[i][2] !== STITCH) { out.push(s[i]); i++; continue; }
    let j = i;
    while (j < s.length && s[j][2] === STITCH) j++;
    const piece = s.slice(i, j);
    const len = piece.reduce((t, q, k) => (k ? t + Math.hypot(q[0] - piece[k - 1][0], q[1] - piece[k - 1][1]) : 0), 0) / 10;
    if (len < minPieceMm || piece.length < 2) { out.push(...piece); i = j; continue; }
    let run = piece;
    if (!locked(run.slice(0, 8))) { const l = lockAt(run[0], run[1]); if (l.length) { run = [run[0], ...l, ...run.slice(1)]; count++; } }
    if (!locked(run.slice(-8))) { const n = run.length, l = lockAt(run[n - 1], run[n - 2]); if (l.length) { run = [...run, ...l]; count++; } }
    out.push(...run);
    i = j;
  }
  return { pattern: build(p, out), count };
}

/** The design as colour blocks with one thread each (missing threads filled, as the formats do). */
function blocksOf(p) {
  return { blocks: p.colorBlocks().map((b) => b.filter((x) => x[2] !== END).map(copy)), threads: p.threadsForBlocks().map((t) => ({ ...t })) };
}
/** Whether a block's last command, jumps aside, is a trim. */
const endsTrimmed = (b) => { let e = b.length - 1; while (e >= 0 && b[e][2] === JUMP) e--; return e >= 0 && b[e][2] === TRIM; };
/** A trim after a block's last stitch, if it ends sewing. */
const trimEnd = (b) => { let e = b.length - 1; while (e >= 0 && b[e][2] === JUMP) e--; if (e >= 0 && b[e][2] === STITCH) b.splice(e + 1, 0, [b[e][0], b[e][1], TRIM]); };
/**
 * Colour blocks joined again: a colour change between blocks (a trim before it where the block ends sewing), a jump
 * to each block's first point when the needle is elsewhere (it starts at 0, 0), and a closing trim when the design
 * had one (endTrim).
 */
function join(p, blocks, threads, endTrim) {
  for (let b = 0; b < blocks.length - 1; b++) trimEnd(blocks[b]);
  if (endTrim && blocks.length) trimEnd(blocks[blocks.length - 1]);
  const out = [];
  let at = [0, 0];
  blocks.forEach((b, k) => {
    if (k) out.push([at[0], at[1], COLOR_CHANGE]);
    const first = b.find((x) => x[2] === STITCH || x[2] === JUMP);
    if (first && first[2] === STITCH && (first[0] !== at[0] || first[1] !== at[1])) out.push([first[0], first[1], JUMP]);
    for (const x of b) { out.push(x); at = [x[0], x[1]]; }
  });
  return build(p, out, threads);
}

/** Colour block k taken out (its thread too). Refused (null) when it is the only block. */
export function deleteBlock(p, k) {
  const { blocks, threads } = blocksOf(p);
  if (blocks.length < 2 || !(k >= 0 && k < blocks.length)) return null;
  const endTrim = endsTrimmed(blocks[blocks.length - 1]);
  blocks.splice(k, 1); threads.splice(k, 1);
  return join(p, blocks, threads, endTrim);
}

/** Colour block k sewn one earlier (by -1) or later (by 1), with its thread. null when it can't move that way. */
export function moveBlock(p, k, by) {
  const { blocks, threads } = blocksOf(p), j = k + by;
  if (!(k >= 0 && k < blocks.length && j >= 0 && j < blocks.length) || by === 0) return null;
  const endTrim = endsTrimmed(blocks[blocks.length - 1]);
  [blocks[k], blocks[j]] = [blocks[j], blocks[k]];
  [threads[k], threads[j]] = [threads[j], threads[k]];
  return join(p, blocks, threads, endTrim);
}

/** Colour block k sewn in another thread colour (0xRRGGBB). */
export function recolourBlock(p, k, color) {
  const { threads } = blocksOf(p);
  if (!(k >= 0 && k < threads.length)) return null;
  threads[k] = { color: color >>> 0 & 0xffffff };
  return build(p, p.stitches, threads);
}

/** The whole design turned 90° clockwise on screen (y down), or the other way for -90, about its middle (whole 0.1 mm, so four turns give it back). */
export function rotate90(p, dir = 1) {
  const [a, b, c, d] = p.sewnBounds(), cx = Math.round((a + c) / 2), cy = Math.round((b + d) / 2);
  return build(p, p.stitches.map((s) => (dir >= 0 ? [cx - (s[1] - cy), cy + (s[0] - cx), s[2]] : [cx + (s[1] - cy), cy - (s[0] - cx), s[2]])));
}

/** The whole design mirrored left to right about its middle. */
export function mirror(p) {
  const [a, , c] = p.sewnBounds(), cx = Math.round((a + c) / 2);
  return build(p, p.stitches.map((s) => [2 * cx - s[0], s[1], s[2]]));
}
