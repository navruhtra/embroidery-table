// Brother PES and PEC.
//
// PEC is what the machine sews: "LA:" + 16-char label, a 48 x 38 one-bit icon size, the colour count less one
// and one Brother palette index per colour, then the stitch block: its length (int24 at +514), 31 FF F0, the
// design's width and height, and the stitches. A stitch step is 7 bits (-64..63) or, with the top bit set,
// 12 bits (±2047) with flags 0x10 jump and 0x20 trim. FE B0 xx is a colour change; FF ends. Y is down. After
// the stitches: one 6 x 38 byte icon of the whole design, then one per colour.
//
// PES wraps PEC: "#PES0001", the offset of the PEC block, and for version 1 a CEmbOne / CSewSeg description
// of the same stitches that Brother's PE-Design reads. Machines read the PEC part. This writes version 1;
// the reader takes any version's PEC block (colours from the PEC palette).
//
// Ported from pyembroidery 1.5.1 PecReader.py / PecWriter.py / PecGraphics.py / PesReader.py / PesWriter.py
// (MIT, github.com/EmbroidePy/pyembroidery).

import { Reader, Writer } from "../bytes.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "../pattern.js";
import { prepare } from "../prepare.js";
import { PEC, nearest, threadOf } from "../threads.js";

export const MAX_STEP = 2047;
const ICON_W = 48, ICON_H = 38;

// The blank icon: a rounded frame, 6 bytes x 38 rows (pyembroidery PecGraphics.blank).
const BLANK_HEX =
  "000000000000f0ffffffff0f080000000010040000000020" +
  "020000000040".repeat(31) +
  "040000000020080000000010f0ffffffff0f000000000000";
const BLANK = Uint8Array.from(BLANK_HEX.match(/../g).map((h) => parseInt(h, 16)));

const signed12 = (b) => { b &= 0xfff; return b > 0x7ff ? b - 0x1000 : b; };
const signed7 = (b) => (b > 63 ? b - 128 : b);

/** Reads the PEC block at the reader's position (just before "LA:"). */
function readPecBlock(r, p) {
  const start = r.p;
  r.skip(3);
  p.meta.name = r.ascii(16).trim();
  r.skip(15);
  r.u8(); // icon byte stride
  r.u8(); // icon height
  r.skip(12);
  const changes = r.u8();
  const colours = changes + 1;
  for (const c of r.bytes(colours)) p.threads.push(threadOf(PEC[c % PEC.length] ?? PEC[20]));
  r.seek(start + 514);
  const length = r.u24le();
  void length;
  r.skip(0x0b);
  while (r.left > 0) {
    let v1 = r.u8(), v2 = r.u8();
    if (v2 == null || (v1 === 0xff && v2 === 0x00)) break;
    if (v1 === 0xfe && v2 === 0xb0) {
      r.skip(1);
      p.colorChange();
      continue;
    }
    let jump = false, trim = false, x, y;
    if (v1 & 0x80) {
      if (v1 & 0x20) trim = true;
      if (v1 & 0x10) jump = true;
      x = signed12((v1 << 8) | v2);
      v2 = r.u8();
      if (v2 == null) break;
    } else x = signed7(v1);
    if (v2 & 0x80) {
      if (v2 & 0x20) trim = true;
      if (v2 & 0x10) jump = true;
      const v3 = r.u8();
      if (v3 == null) break;
      y = signed12((v2 << 8) | v3);
    } else y = signed7(v2);
    if (jump) p.move(x, y);
    else if (trim) { p.trim(); p.move(x, y); }
    else p.stitch(x, y);
  }
  p.end();
}

/** Two blocks in a row with the same thread: the change between them is a stop. */
function duplicateColourAsStop(p) {
  const threads = [];
  let block = 0;
  if (p.threads[0]) threads.push(p.threads[0]);
  for (const s of p.stitches) {
    if (s[2] !== COLOR_CHANGE) continue;
    const a = p.threads[block], b = p.threads[block + 1];
    block++;
    if (a && b && a.color === b.color) s[2] = STOP;
    else if (b) threads.push(b);
  }
  p.threads = threads;
}

/** @param {Uint8Array} bytes */
export function readPes(bytes) {
  const p = new Pattern();
  const r = new Reader(bytes);
  const sig = r.ascii(8);
  p.meta.signature = sig;
  if (sig === "#PEC0001") readPecBlock(r, p);
  else {
    if (!sig.startsWith("#PES")) throw new Error("not a PES file");
    const pecAt = r.u32le();
    r.seek(pecAt);
    readPecBlock(r, p);
  }
  duplicateColourAsStop(p);
  return p;
}
export const readPec = readPes;

/** A stop in PES/PEC is written as a change to the same thread again. */
function stopAsDuplicateColour(p) {
  const threads = p.threadsForBlocks();
  const out = [threads[0]];
  let block = 0;
  for (const s of p.stitches) {
    if (s[2] === COLOR_CHANGE) { block++; out.push(threads[block]); }
    else if (s[2] === STOP) { s[2] = COLOR_CHANGE; out.push(out[out.length - 1]); }
  }
  p.threads = out;
}

function mark(icon, x, y) {
  if (x < 0 || y < 0 || x >= ICON_W || y >= ICON_H) return;
  icon[y * 6 + (x >> 3)] |= 1 << (x & 7);
}
function drawScaled(bounds, points, icon, buffer = 5) {
  const [l, t, r, b] = bounds;
  const dw = r - l || 1, dh = b - t || 1;
  const scale = Math.min((ICON_W - buffer) / dw, (ICON_H - buffer) / dh);
  const tx = -((r + l) / 2) * scale + ICON_W / 2, ty = -((b + t) / 2) * scale + ICON_H / 2;
  for (const [x, y] of points) mark(icon, Math.floor(x * scale + tx), Math.floor(y * scale + ty));
}

function value(w, v, long = false, flag = 0) {
  if (!long && v > -64 && v < 63) w.u8(v & 0x7f);
  else {
    let x = (v & 0x0fff) | 0x8000 | (flag << 8);
    w.u8((x >> 8) & 0xff);
    w.u8(x & 0xff);
  }
}

function pecEncode(p, w) {
  let colourTwo = true, jumping = true, init = true, xx = 0, yy = 0;
  for (const [x, y, cmd] of p.stitches) {
    const dx = Math.round(x - xx), dy = Math.round(y - yy);
    xx += dx;
    yy += dy;
    if (cmd === STITCH) {
      if (jumping) {
        if (dx !== 0 && dy !== 0) { value(w, 0); value(w, 0); }
        jumping = false;
      }
      value(w, dx);
      value(w, dy);
    } else if (cmd === JUMP) {
      jumping = true;
      const flag = init ? 0x10 : 0x20;
      value(w, dx, true, flag);
      value(w, dy, true, flag);
    } else if (cmd === COLOR_CHANGE) {
      if (jumping) { value(w, 0); value(w, 0); jumping = false; }
      w.raw([0xfe, 0xb0, colourTwo ? 2 : 1]);
      colourTwo = !colourTwo;
    } else if (cmd === END) {
      w.u8(0xff);
      break;
    }
    init = false;
  }
}

/** Brother palette index per block; each distinct thread takes its own nearest free entry. */
function pecPalette(threads) {
  const pal = PEC.slice();
  const chart = new Array(PEC.length).fill(null);
  const seen = new Set();
  for (const t of threads) {
    if (seen.has(t.color)) continue;
    seen.add(t.color);
    const i = nearest(t.color, pal);
    if (i == null) break;
    pal[i] = null;
    chart[i] = [t.color];
  }
  return threads.map((t) => nearest(t.color, chart));
}

function writePec(p, w) {
  const bounds = p.bounds();
  const name = (p.meta.name ?? "Untitled").slice(0, 8);
  w.ascii(`LA:${name.padEnd(16)}\r`);
  w.raw([0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0xff, 0x00]);
  w.u8(ICON_W / 8);
  w.u8(ICON_H);
  const indices = pecPalette(p.threads);
  for (let i = 0; i < 12; i++) w.u8(0x20);
  w.u8(indices.length - 1);
  w.raw(indices);
  for (let i = indices.length; i < 463; i++) w.u8(0x20);
  const width = bounds[2] - bounds[0], height = bounds[3] - bounds[1];
  const start = w.tell();
  w.raw([0, 0]);
  w.u24le(0);
  w.raw([0x31, 0xff, 0xf0]);
  w.u16le(Math.round(width));
  w.u16le(Math.round(height));
  w.u16le(0x1e0);
  w.u16le(0x1b0);
  pecEncode(p, w);
  const length = w.tell() - start;
  const here = w.tell();
  w.seek(start + 2);
  w.u24le(length);
  w.seek(here);
  // Icons: the whole design, then each colour.
  const all = BLANK.slice();
  drawScaled(bounds, p.stitches.filter((s) => s[2] === STITCH), all, 4);
  w.raw(all);
  for (const block of p.colorBlocks()) {
    const icon = BLANK.slice();
    drawScaled(bounds, block.filter((s) => s[2] === STITCH), icon, 5);
    w.raw(icon);
  }
}

function commandBlocks(stitches) {
  const blocks = [];
  let cur = [];
  for (const s of stitches) {
    if (cur.length && cur[0][2] !== s[2]) { blocks.push(cur); cur = []; }
    cur.push(s);
  }
  if (cur.length) blocks.push(cur);
  return blocks;
}

function writePesBlocks(w, p, left, top, right, bottom, cx, cy) {
  const str16 = (s) => { w.u16le(s.length); w.ascii(s); };
  str16("CEmbOne");
  const width = right - left, height = bottom - top;
  for (let i = 0; i < 8; i++) w.u16le(0);
  const transX = 350 + 1300 / 2 - width / 2, transY = 100 + height + 1800 / 2 - height / 2;
  for (const f of [1, 0, 0, 1, transX, transY]) w.f32le(f);
  w.u16le(1); w.u16le(0); w.u16le(0);
  w.u16le(Math.trunc(width));
  w.u16le(Math.trunc(height));
  w.raw([0, 0, 0, 0, 0, 0, 0, 0]);
  const sectionsAt = w.tell();
  w.u16le(0);
  w.u16le(0xffff);
  w.u16le(0x0000);
  str16("CSewSeg");
  const ax = left + cx, ay = bottom + cy;
  const threads = p.threads;
  let colourIndex = 0;
  let colourCode = nearest(threads[0].color, PEC);
  let sx = 0, sy = 0, section = 0, prevCode = -1, flag = -1;
  const log = [];
  for (const blk of commandBlocks(p.stitches)) {
    const cmd = blk[0][2];
    let segs, f;
    if (cmd === JUMP) {
      const last = blk[blk.length - 1];
      segs = [[sx - ax, sy - ay], [last[0] - ax, last[1] - ay]];
      f = 1;
    } else if (cmd === COLOR_CHANGE) {
      colourIndex++;
      colourCode = nearest((threads[colourIndex] ?? threads[threads.length - 1]).color, PEC);
      continue;
    } else if (cmd === STITCH) {
      segs = blk.map((s) => { sx = s[0]; sy = s[1]; return [s[0] - ax, s[1] - ay]; });
      f = 0;
    } else continue;
    if (flag !== -1) w.u16le(0x8003);
    flag = f;
    if (prevCode !== colourCode) { log.push([section, colourCode]); prevCode = colourCode; }
    w.u16le(f);
    w.u16le(colourCode);
    w.u16le(segs.length);
    for (const [x, y] of segs) { w.u16le(Math.trunc(x)); w.u16le(Math.trunc(y)); }
    section++;
  }
  w.u16le(log.length);
  for (const [s, c] of log) { w.u16le(s); w.u16le(c); }
  const here = w.tell();
  w.seek(sectionsAt);
  w.u16le(section);
  w.seek(here);
  w.u16le(0);
  w.u16le(0);
}

/** @param {Pattern} pattern */
export function writePes(pattern) {
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  stopAsDuplicateColour(p);
  const w = new Writer();
  w.ascii("#PES0001");
  const [l0, t0, r0, b0] = p.bounds();
  const cx = (r0 + l0) / 2, cy = (b0 + t0) / 2;
  const pecAt = w.tell();
  w.u32le(0);
  const hasStitches = p.stitches.length > 1;
  w.u16le(1); w.u16le(1); w.u16le(hasStitches ? 1 : 0);
  w.u16le(hasStitches ? 0xffff : 0);
  w.u16le(0);
  if (hasStitches) writePesBlocks(w, p, l0 - cx, t0 - cy, r0 - cx, b0 - cy, cx, cy);
  const here = w.tell();
  w.seek(pecAt);
  w.u32le(here);
  w.seek(here);
  writePec(p, w);
  return w.result();
}

/** @param {Pattern} pattern */
export function writePecFile(pattern) {
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  stopAsDuplicateColour(p);
  const w = new Writer();
  w.ascii("#PEC0001");
  writePec(p, w);
  return w.result();
}
