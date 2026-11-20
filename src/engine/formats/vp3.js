// Pfaff / Husqvarna Viking VP3. Big-endian, nested blocks each with a byte length: file (00 02 00), design
// (00 03 00), then one colour block (00 05 00) per thread with its start position, the thread (RGB, type,
// weight, catalog, description, brand) and a stitch block (00 01 00, 0A F6 00). Positions in the headers are in
// 1/1000 mm (0.1 mm x 100); stitch steps are signed bytes, or 80 01 + two int16 for a long step. 80 03 is a
// trim. VP3 has no jump: a move is a long step after a trim. Y is down in the stitch data.
//
// Ported from pyembroidery 1.5.1 Vp3Reader.py / Vp3Writer.py (MIT, github.com/EmbroidePy/pyembroidery).

import { Reader, Writer } from "../bytes.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "../pattern.js";
import { prepare } from "../prepare.js";

export const MAX_STITCH = 255, MAX_JUMP = 3200;

const skipStr = (r) => r.skip(r.u16be());
const readStr8 = (r) => new TextDecoder().decode(r.bytes(r.u16be()));

/** @param {Uint8Array} bytes */
export function readVp3(bytes) {
  const p = new Pattern();
  const r = new Reader(bytes);
  r.skip(6); // %vsm%\0
  skipStr(r);
  r.skip(7);
  skipStr(r);
  r.skip(32);
  const centerX = r.s32be() / 100, centerY = -(r.s32be() / 100);
  r.skip(27);
  skipStr(r);
  r.skip(24);
  skipStr(r);
  const colours = r.u16be();
  for (let i = 0; i < colours; i++) {
    r.skip(3);
    const dist = r.u32be();
    const end = dist + r.p;
    const sx = r.s32be() / 100, sy = -(r.s32be() / 100);
    const ax = sx + centerX, ay = sy + centerY;
    if (ax !== 0 && ay !== 0) {
      p.addAbs(JUMP, ax, ay);
    }
    // Thread.
    const nColours = r.u8();
    r.u8(); // transition
    let color = 0;
    for (let m = 0; m < nColours; m++) { color = r.u24be(); r.u8(); r.u16be(); }
    r.u8(); // type
    r.u8(); // weight
    const catalog = readStr8(r), description = readStr8(r), brand = readStr8(r);
    p.threads.push({ color, catalog, description, brand });
    r.skip(15);
    r.skip(3);
    const data = r.bytes(end - r.p);
    const s8 = (v) => (v > 127 ? v - 256 : v);
    let i2 = 0;
    while (i2 < data.length - 1) {
      let x = s8(data[i2]), y = s8(data[i2 + 1]);
      i2 += 2;
      if ((x & 0xff) !== 0x80) { p.stitch(x, y); continue; }
      if (y === 0x01) {
        const s16 = (a, b) => { const v = (a << 8) | b; return v > 0x7fff ? v - 0x10000 : v; };
        x = s16(data[i2], data[i2 + 1]);
        i2 += 2;
        y = s16(data[i2], data[i2 + 1]);
        i2 += 2;
        p.stitch(x, y);
        i2 += 2;
      } else if (y === 0x03) p.trim();
    }
    if (i + 1 < colours) p.colorChange();
  }
  p.end();
  return p;
}

function str16(w, s) { w.u16be(s.length * 2); w.utf16be(s); }
function str8(w, s) { const b = new TextEncoder().encode(s); w.u16be(b.length); w.raw(b); }
function patch(w, at) {
  const here = w.tell();
  w.seek(at);
  w.u32be(here - at - 4);
  w.seek(here);
}

/**
 * VP3 has no stop command: a stop is a new colour block in the same thread, which the machine pauses for (as PES
 * writes it). Without this, an appliqué's stops would vanish.
 */
function stopsAsBlocks(pattern) {
  if (!pattern.stitches.some((s) => s[2] === STOP)) return pattern;
  const q = pattern.clone(), threads = pattern.threadsForBlocks();
  q.threads = [];
  let block = 0;
  q.threads.push({ ...threads[0] });
  for (const s of q.stitches) {
    if (s[2] === COLOR_CHANGE) { block++; q.threads.push({ ...threads[block] }); }
    else if (s[2] === STOP) { s[2] = COLOR_CHANGE; q.threads.push({ ...threads[block] }); }
  }
  return q;
}

/** @param {Pattern} pattern */
export function writeVp3(pattern) {
  const p = prepare(stopsAsBlocks(pattern), { maxStitch: MAX_STITCH, maxJump: MAX_JUMP });
  const threads = p.threadsForBlocks();
  // Blocks keep their leading COLOR_CHANGE (as pyembroidery), which the stitch writer skips.
  const blocks = [];
  let last = 0;
  p.stitches.forEach((s, i) => { if (s[2] === COLOR_CHANGE) { blocks.push(p.stitches.slice(last, i)); last = i; } });
  blocks.push(p.stitches.slice(last));
  const w = new Writer();
  w.ascii("%vsm%");
  w.u8(0);
  str16(w, "Produced by     Software Ltd");
  w.raw([0x00, 0x02, 0x00]);
  const fileAt = w.tell();
  w.u32be(0);
  str16(w, "");
  const [l, t, r, b] = p.bounds();
  w.u32be(Math.trunc(r * 100));
  w.u32be(Math.trunc(t * -100));
  w.u32be(Math.trunc(l * 100));
  w.u32be(Math.trunc(b * -100));
  w.u32be(p.stitches.length - p.count(END));
  w.u8(0);
  w.u8(blocks.length);
  w.u8(12);
  w.u8(0);
  w.u8(1);
  // Design block.
  w.raw([0x00, 0x03, 0x00]);
  const designAt = w.tell();
  w.u32be(0);
  const width = r - l, height = b - t, hw = width / 2, hh = height / 2;
  // Whole 0.1 mm centre: block starts are stored relative to it, and a half-unit centre (pyembroidery's
  // writer) puts later colours 0.1 mm off when read back.
  const cx = Math.trunc(r - hw), cy = Math.trunc(b - hh);
  w.u32be(Math.trunc(cx) * 100);
  w.u32be(Math.trunc(cy) * -100);
  w.raw([0, 0, 0]);
  w.u32be(Math.trunc(hw) * -100);
  w.u32be(Math.trunc(hw) * 100);
  w.u32be(Math.trunc(hh) * -100);
  w.u32be(Math.trunc(hh) * 100);
  w.u32be(Math.trunc(width) * 100);
  w.u32be(Math.trunc(height) * 100);
  str16(w, "");
  w.raw([0x64, 0x64]);
  w.u32be(4096);
  w.u32be(0);
  w.u32be(0);
  w.u32be(4096);
  w.ascii("xxPP");
  w.raw([0x01, 0x00]);
  str16(w, "Produced by     Software Ltd");
  w.u16be(blocks.length);
  blocks.forEach((st, bi) => {
    const thread = threads[bi];
    w.raw([0x00, 0x05, 0x00]);
    const blockAt = w.tell();
    w.u32be(0);
    let fx = 0, fy = 0, lx = 0, ly = 0;
    if (st.length) {
      // VP3 has no jumps: a block starts where its first stitch is (a split jump before it would mislead).
      [fx, fy] = (st.find((c) => c[2] === STITCH) ?? st[0]);
      // pyembroidery writes the first block as starting at 0,0, so the first stitch is one long step from the
      // origin. Readers (pyembroidery's too) jump to a first start only when both its coordinates are non-zero;
      // then the real start is written, otherwise 0,0 as before.
      if (bi === 0 && (Math.trunc(fx) === 0 || Math.trunc(fy) === 0)) { fx = 0; fy = 0; }
      [lx, ly] = st[st.length - 1];
    }
    w.u32be(Math.trunc(fx - cx) * 100);
    w.u32be(Math.trunc(-(fy - cy)) * 100);
    w.raw([0x01, 0x00]);
    w.u24be(thread.color);
    w.raw([0x00, 0x00, 0x00, 0x05, 0x28]);
    str8(w, thread.catalog ?? "");
    str8(w, thread.description ?? "#" + thread.color.toString(16).padStart(6, "0"));
    str8(w, thread.brand ?? "");
    w.u32be(Math.trunc(lx - fx) * 100);
    w.u32be(Math.trunc(-(ly - fy)) * 100);
    w.raw([0x00, 0x01, 0x00]);
    const stAt = w.tell();
    w.u32be(0);
    w.raw([0x0a, 0xf6, 0x00]);
    let x0 = fx, y0 = fy;
    for (const [x, y, cmd] of st) {
      if (cmd === END) { w.raw([0x80, 0x03]); break; }
      if (cmd === TRIM) { w.raw([0x80, 0x03]); continue; }
      if (cmd !== STITCH) continue; // colour change, stop and jump carry no record
      const dx = Math.trunc(x - x0), dy = Math.trunc(y - y0);
      x0 += dx;
      y0 += dy;
      if (dx >= -127 && dx <= 127 && dy >= -127 && dy <= 127) { w.u8(dx); w.u8(dy); }
      else {
        // A long step holds ±32767 (3.2 m); longer moves go as several.
        const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 32767);
        let px = 0, py = 0;
        for (let k = 1; k <= n; k++) {
          const sx = Math.round((dx * k) / n) - px, sy = Math.round((dy * k) / n) - py;
          px += sx;
          py += sy;
          w.raw([0x80, 0x01]); w.u16be(sx); w.u16be(sy); w.raw([0x80, 0x02]);
        }
      }
    }
    patch(w, stAt);
    w.u8(0);
    patch(w, blockAt);
  });
  patch(w, designAt);
  patch(w, fileAt);
  return w.result();
}
