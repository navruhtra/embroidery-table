// Barudan U01 (FDR): a 256-byte header, then 3-byte records [control, |dy|, |dx|]. The control's bit 0x20 makes
// dx negative and 0x40 makes dy positive (down; without it the step goes up), and its low 5 bits are the command: 0x00
// stitch, 0x01 jump, 0x02-0x05 fast or slow (then a stitch or jump), 0x06 and 0x07 trim, 0x08 stop (C00),
// 0x09-0x17 needle 1 to 15 (C01-C15), 0x18 end. No thread colours: the needle numbers are the colour order.
//
// Ported from pyembroidery 1.5.1 U01Reader.py / U01Writer.py (MIT, github.com/EmbroidePy/pyembroidery). The table
// has no needle command: the needle set before anything is sewn is dropped, and each later one is a colour change
// (where pyembroidery reads NEEDLE_SET). Written as pyembroidery writes it: a needle set at the start of each colour
// block, needle 1, 2, ... (from 15 on, (n mod 15) + 1).

import { Reader, Writer } from "../bytes.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "../pattern.js";
import { prepare } from "../prepare.js";

export const MAX_STEP = 127;

/** @param {Uint8Array} bytes */
export function readU01(bytes) {
  const p = new Pattern();
  const r = new Reader(bytes);
  r.seek(0x100);
  let sewn = false;
  while (r.left >= 3) {
    const ctrl = r.u8(), by = r.u8(), bx = r.u8();
    let dx = bx, dy = -by;
    if (ctrl & 0x20) dx = -dx;
    if (ctrl & 0x40) dy = -dy;
    const cmd = ctrl & 0x1f, moved = dx !== 0 || dy !== 0;
    if (cmd === 0x00) { p.stitch(dx, dy); sewn = true; continue; }
    if (cmd === 0x01) { p.move(dx, dy); continue; }
    if (cmd >= 0x02 && cmd <= 0x05) {
      // fast or slow: a speed for the machine, not kept here; the step itself is a stitch (even) or a jump (odd)
      if (moved) { if (cmd & 1) p.move(dx, dy); else { p.stitch(dx, dy); sewn = true; } }
      continue;
    }
    if (cmd === 0x06 || cmd === 0x07) { p.trim(); if (moved) p.move(dx, dy); continue; }
    if (cmd === 0x08) { p.stop(); if (moved) p.move(dx, dy); continue; }
    if (cmd >= 0x09 && cmd <= 0x17) {
      if (sewn) p.colorChange();
      if (moved) p.move(dx, dy);
      continue;
    }
    break; // 0x18 end, or anything not known
  }
  p.end();
  return p;
}

/** A needle number for colour block k (0 first), as pyembroidery numbers them. */
const needleFor = (k) => { const n = k + 1; return n >= 15 ? (n % 15) + 1 : n; };

/** @param {Pattern} pattern */
export function writeU01(pattern) {
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  const w = new Writer();
  for (let i = 0; i < 0x80; i++) w.u8(0x30); // "0"
  const s = p.stitches;
  const [a, b, c, d] = p.bounds(), last = s[s.length - 1] ?? [0, 0];
  w.u16le(a); w.u16le(-d); w.u16le(c); w.u16le(-b);
  w.u32le(0);
  w.u32le(s.length + 1);
  w.u16le(last[0]); w.u16le(-last[1]);
  while (w.tell() < 0x100) w.u8(0);
  const rec = (cmd, dx, dy) => {
    let ctrl = 0x80 | cmd;
    if (dy >= 0) ctrl |= 0x40;
    if (dx <= 0) ctrl |= 0x20;
    w.raw([ctrl, Math.abs(dy), Math.abs(dx)]);
  };
  let xx = 0, yy = 0, block = 0;
  rec(0x08 + needleFor(0), 0, 0);
  for (const [x, y, cmd] of s) {
    const dx = x - xx, dy = y - yy;
    xx = x; yy = y;
    if (cmd === STITCH) rec(0x00, dx, dy);
    else if (cmd === JUMP) rec(0x01, dx, dy);
    else if (cmd === TRIM) rec(0x07, dx, dy);
    else if (cmd === STOP) rec(0x08, dx, dy);
    else if (cmd === COLOR_CHANGE) rec(0x08 + needleFor(++block), dx, dy);
  }
  w.raw([0xf8, 0x00, 0x00]);
  return w.result();
}
