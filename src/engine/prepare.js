// Makes a design writable in a given format: every move fits the format's largest step, and it ends with END.
//
// A machine format can only express a step up to some length (DST 12.1 mm, EXP and JEF 12.7 mm, PEC 204.7 mm).
// A longer stitch is split into equal stitches; a longer jump into equal jumps. Positions are rounded to whole
// 0.1 mm, which is the formats' resolution. Colour changes, stops and trims stay where the needle is.

import { STITCH, JUMP, TRIM, STOP, END, COLOR_CHANGE, Pattern } from "./pattern.js";

/**
 * @param {Pattern} pattern
 * @param {{maxStitch:number, maxJump:number}} limits in 0.1 mm
 * @returns {Pattern} a new pattern; the input is not changed
 */
export function prepare(pattern, { maxStitch, maxJump }) {
  const out = new Pattern();
  out.threads = pattern.threads.map((t) => ({ ...t }));
  out.meta = { ...pattern.meta };
  let x = 0, y = 0;
  for (const [sx, sy, cmd] of pattern.stitches) {
    if (cmd === END) break;
    const tx = Math.round(sx), ty = Math.round(sy);
    if (cmd === STITCH || cmd === JUMP) {
      const limit = cmd === STITCH ? maxStitch : maxJump;
      const dx = tx - x, dy = ty - y;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / limit));
      for (let i = 1; i <= steps; i++) {
        const nx = x + Math.round((dx * i) / steps), ny = y + Math.round((dy * i) / steps);
        out.stitches.push([nx, ny, cmd]);
      }
      x = tx;
      y = ty;
      continue;
    }
    if (cmd === TRIM || cmd === STOP || cmd === COLOR_CHANGE) {
      // The command acts where the needle is. If the source moved with it, move first.
      if (tx !== x || ty !== y) {
        const dx = tx - x, dy = ty - y;
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxJump));
        for (let i = 1; i <= steps; i++) out.stitches.push([x + Math.round((dx * i) / steps), y + Math.round((dy * i) / steps), JUMP]);
        x = tx;
        y = ty;
      }
      out.stitches.push([x, y, cmd]);
    }
  }
  out.stitches.push([x, y, END]);
  return out;
}

/**
 * Removes stitches shorter than `minMm` (at the file's 0.1 mm resolution) by dropping needle points, never across
 * a command: within a run of stitches, a point too close to the last kept one is skipped; the run's last point is
 * always kept (the point before it gives way instead). Locks shorter than the minimum disappear too, so lock size
 * should be at least the minimum. Returns a new pattern and how many points were dropped.
 */
export function enforceMinStitch(pattern, minMm) {
  const min = minMm * 10 - 0.05;
  const out = new Pattern();
  out.threads = pattern.threads.map((t) => ({ ...t }));
  out.meta = { ...pattern.meta };
  let dropped = 0;
  const s = pattern.stitches.map((p) => [Math.round(p[0]), Math.round(p[1]), p[2]]);
  let i = 0;
  while (i < s.length) {
    if (s[i][2] !== STITCH) { out.stitches.push(s[i]); i++; continue; }
    let j = i;
    while (j < s.length && s[j][2] === STITCH) j++;
    // The run s[i..j-1]: measured from the point before it (where the needle is) if that is a stitch position.
    const run = s.slice(i, j);
    const kept = [run[0]];
    for (let k = 1; k < run.length; k++) {
      const last = kept[kept.length - 1];
      const d = Math.hypot(run[k][0] - last[0], run[k][1] - last[1]);
      if (d >= min) kept.push(run[k]);
      else if (k === run.length - 1) {
        // Keep the end; the previous kept point gives way if that leaves no short stitch behind it.
        if (kept.length > 1) {
          const before = kept[kept.length - 2];
          if (Math.hypot(run[k][0] - before[0], run[k][1] - before[1]) >= min) kept[kept.length - 1] = run[k];
          else kept.push(run[k]);
        } else kept.push(run[k]);
        dropped++;
      } else dropped++;
    }
    out.stitches.push(...kept);
    i = j;
  }
  return { pattern: out, dropped };
}
