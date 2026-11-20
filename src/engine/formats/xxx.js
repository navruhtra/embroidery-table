// Singer XXX: a 256-byte header (the colour count at 0x27), then the stitches: two signed bytes [dx, -dy] for a
// stitch; 7D or 7E then two 16-bit little-endian values for a long move; 7F then a command byte and a step:
// 7F 01 jump, 7F 03 trim (then the step as a move), 7F 08 or 7F 0A-17 colour change, 7F 7F or 7F 18 end. After the
// end marker (7F 7F 02 14) and two bytes, each thread as a big-endian 00 RR GG BB. Y is up.
//
// Ported from pyembroidery 1.5.1 XxxReader.py / XxxWriter.py (MIT, github.com/EmbroidePy/pyembroidery). Written as
// pyembroidery writes it ("header b"), stitches and jumps up to 12.3 mm a record (its writer keeps a stitch byte
// under 124 so it never reads as 7D-7F), a stop as a colour change in the same thread (XXX has no stop).

import { Reader, Writer } from "../bytes.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "../pattern.js";
import { prepare } from "../prepare.js";

export const MAX_STEP = 123;
const s8 = (v) => (v > 127 ? v - 256 : v);
const s16 = (v) => (v > 32767 ? v - 65536 : v);

/** @param {Uint8Array} bytes */
export function readXxx(bytes) {
  const p = new Pattern();
  const r = new Reader(bytes);
  r.seek(0x27);
  const colours = r.u16le() ?? 0;
  r.seek(0x100);
  while (r.left > 0) {
    const b1 = r.u8();
    if (b1 === 0x7d || b1 === 0x7e) {
      if (r.left < 4) break;
      const x = s16(r.u16le()), y = s16(r.u16le());
      p.move(x, -y);
      continue;
    }
    const b2 = r.u8();
    if (b2 == null) break;
    if (b1 !== 0x7f) { p.stitch(s8(b1), -s8(b2)); continue; }
    const b3 = r.u8(), b4 = r.u8();
    if (b4 == null) break;
    if (b2 === 0x01) p.move(s8(b3), -s8(b4));
    else if (b2 === 0x03) { p.trim(); const x = s8(b3), y = -s8(b4); if (x !== 0 || y !== 0) p.move(x, y); }
    else if (b2 === 0x08 || (b2 >= 0x0a && b2 <= 0x17)) p.colorChange();
    else if (b2 === 0x7f || b2 === 0x18) break;
    // other commands are skipped, as pyembroidery does
  }
  p.end();
  r.skip(2);
  for (let i = 0; i < colours && r.left >= 4; i++) p.threads.push({ color: r.u32be() & 0xffffff });
  return p;
}

/** @param {Pattern} pattern */
export function writeXxx(pattern) {
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  const s = p.stitches;
  // one thread per colour break written: a stop repeats the thread it stops in
  const blocks = pattern.threadsForBlocks(), threads = [blocks[0]];
  let block = 0;
  for (const [, , cmd] of s) {
    if (cmd === COLOR_CHANGE) threads.push(blocks[++block] ?? blocks[blocks.length - 1]);
    else if (cmd === STOP) threads.push(blocks[block]);
  }
  const w = new Writer();
  const zeros = (n) => { for (let i = 0; i < n; i++) w.u8(0); };
  const [a, b, c, d] = p.bounds(), last = s[s.length - 1] ?? [0, 0];
  zeros(0x17);
  w.u32le(s.length - 1); // the END is not counted
  zeros(0x0c);
  w.u32le(threads.length);
  w.u16le(0);
  w.u16le(c - a); w.u16le(d - b);
  w.u16le(last[0]); w.u16le(-last[1]);
  w.u16le(-a); w.u16le(d);
  zeros(0x42);
  w.u16le(0); w.u16le(0);
  zeros(0x73);
  w.u16le(0x20);
  zeros(0x08);
  const endAt = w.tell();
  w.u32le(0); // where the stitches end, filled in below
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of s) {
    const dx = x - xx, dy = y - yy;
    xx = x; yy = y;
    if (cmd === STITCH) w.raw([dx & 255, -dy & 255]);
    else if (cmd === JUMP) w.raw([0x7f, 0x01, dx & 255, -dy & 255]);
    else if (cmd === TRIM) w.raw([0x7f, 0x03, dx & 255, -dy & 255]);
    else if (cmd === COLOR_CHANGE || cmd === STOP) w.raw([0x7f, 0x08, dx & 255, -dy & 255]);
  }
  const end = w.tell();
  w.seek(endAt); w.u32le(end); w.seek(end);
  w.raw([0x7f, 0x7f, 0x02, 0x14]);
  w.raw([0x00, 0x00]);
  for (const t of threads) w.raw([0x00, (t.color >> 16) & 255, (t.color >> 8) & 255, t.color & 255]);
  for (let i = threads.length; i < 21; i++) w.u32le(0);
  w.u32le(0xffffff00);
  w.raw([0x00, 0x01]);
  return w.result();
}
