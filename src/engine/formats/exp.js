// Melco EXP: no header, no colours. Pairs of signed bytes, one stitch each (±127, 12.7 mm). 0x80 escapes a
// command: 80 01 colour change, 80 02 stitch, 80 04 jump (then a step), 80 80 trim. Y is up.
//
// Ported from pyembroidery 1.5.1 ExpReader.py / ExpWriter.py (MIT, github.com/EmbroidePy/pyembroidery).

import { Reader, Writer } from "../bytes.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "../pattern.js";
import { prepare } from "../prepare.js";

export const MAX_STEP = 127;
const s8 = (v) => (v > 127 ? v - 256 : v);

/** @param {Uint8Array} bytes */
export function readExp(bytes) {
  const p = new Pattern();
  const r = new Reader(bytes);
  while (r.left >= 2) {
    const a = r.u8(), b = r.u8();
    if (a !== 0x80) {
      p.stitch(s8(a), -s8(b));
      continue;
    }
    const control = b;
    if (r.left < 2) break;
    const x = s8(r.u8()), y = -s8(r.u8());
    if (control === 0x80) p.trim();
    else if (control === 0x02) p.stitch(x, y);
    else if (control === 0x04) p.move(x, y);
    else if (control === 0x01) {
      p.colorChange();
      if (x !== 0 || y !== 0) p.move(x, y);
    } else break;
  }
  p.end();
  return p;
}

/** @param {Pattern} pattern */
export function writeExp(pattern) {
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  const w = new Writer();
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of p.stitches) {
    const dx = x - xx, dy = y - yy;
    xx = x;
    yy = y;
    if (cmd === STITCH) {
      // A step of exactly -128 cannot occur (limit 127), so a stitch byte never reads as the 0x80 escape.
      w.u8(dx);
      w.u8(-dy);
    } else if (cmd === JUMP) {
      w.raw([0x80, 0x04]);
      w.u8(dx);
      w.u8(-dy);
    } else if (cmd === TRIM) w.raw([0x80, 0x80, 0x07, 0x00]);
    else if (cmd === COLOR_CHANGE || cmd === STOP) w.raw([0x80, 0x01, 0x00, 0x00]);
  }
  return w.result();
}
