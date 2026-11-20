// Janome JEF. Little-endian int32 header: stitch offset (0x74 + 8 per colour), flags 0x14, a 14-char date and
// two zero bytes, colour count, point count, hoop code, the design's half-extents (4 x int32), then edge
// distances for four hoops (4 x 4 x int32, -1 when the design does not fit). Then one int32 Janome palette
// index per colour and one int32 type (0x0D) per colour. Stitches are signed byte pairs (±127); 0x80 escapes:
// 80 01 colour change, 80 02 jump (80 02 00 00 repeated reads as a trim on machines set to cut), 80 10 end.
// Y is up.
//
// Ported from pyembroidery 1.5.1 JefReader.py / JefWriter.py (MIT, github.com/EmbroidePy/pyembroidery).

import { Reader, Writer } from "../bytes.js";
import { Pattern, interpolateTrims, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "../pattern.js";
import { prepare } from "../prepare.js";
import { JEF, nearest, threadOf } from "../threads.js";

export const MAX_STEP = 127;
export const HOOP = { "110x110": 0, "50x50": 1, "140x200": 2, "126x110": 3, "200x200": 4 };
const s8 = (v) => (v > 127 ? v - 256 : v);

/** @param {Uint8Array} bytes @param {{trimAt?:number, trimDistance?:number|null}} [opts] */
export function readJef(bytes, opts = {}) {
  const p = new Pattern();
  const r = new Reader(bytes);
  const stitchOffset = r.u32le();
  r.skip(20);
  const colours = r.u32le();
  r.skip(88);
  const slots = [];
  for (let i = 0; i < colours; i++) {
    const index = Math.abs(r.s32le());
    slots.push(index === 0 ? null : threadOf(JEF[index % JEF.length]));
  }
  // Index 0 marks a stop (same thread) rather than a new colour.
  let slot = 1;
  r.seek(stitchOffset);
  while (r.left >= 2) {
    const a = r.u8(), b = r.u8();
    if (a !== 0x80) {
      p.stitch(s8(a), -s8(b));
      continue;
    }
    if (b === 0x10) break;
    if (r.left < 2) break;
    const x = s8(r.u8()), y = -s8(r.u8());
    if (b === 0x02) p.move(x, y);
    else if (b === 0x01) {
      if (slot < slots.length && slots[slot] === null) {
        p.stop();
        slots.splice(slot, 1);
      } else {
        p.colorChange();
        slot++;
      }
    } else break;
  }
  p.end();
  p.threads = slots.filter(Boolean);
  // As pyembroidery: no cut by count unless asked; a jump run over 3 mm is a cut.
  return interpolateTrims(p, opts.trimAt ?? null, opts.trimDistance === undefined ? 30 : opts.trimDistance);
}

export function hoopFor(width, height) {
  if (width < 500 && height < 500) return HOOP["50x50"];
  if (width < 1260 && height < 1100) return HOOP["126x110"];
  if (width < 1400 && height < 2000) return HOOP["140x200"];
  if (width < 2000 && height < 2000) return HOOP["200x200"];
  return HOOP["110x110"];
}

function edge(w, x, y) {
  if (Math.min(x, y) >= 0) { w.u32le(x); w.u32le(y); w.u32le(x); w.u32le(y); }
  else { w.u32le(-1); w.u32le(-1); w.u32le(-1); w.u32le(-1); }
}

/**
 * @param {Pattern} pattern
 * @param {{trims?:boolean, trimAt?:number, date?:string}} [opts] trims: write each cut as 3 empty jumps
 */
export function writeJef(pattern, opts = {}) {
  const trims = opts.trims ?? false;
  const trimAt = opts.trimAt ?? 3;
  const date = opts.date ?? new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  const threads = p.threadsForBlocks();
  // Palette: nearest Janome colour per block; two different threads in a row never share an index.
  const palette = [];
  let lastIndex = null, lastThread = null, block = 0, toggled = false;
  const pick = (t) => {
    let idx = nearest(t.color, JEF);
    if (lastIndex === idx && lastThread !== t && lastThread && lastThread.color !== t.color) {
      const copy = JEF.slice();
      copy[idx] = null;
      idx = nearest(t.color, copy);
    }
    return idx;
  };
  palette.push(pick(threads[0]));
  lastIndex = palette[0];
  lastThread = threads[0];
  for (const [, , cmd] of p.stitches) {
    if (cmd === COLOR_CHANGE) {
      block++;
      const t = threads[block];
      const idx = pick(t);
      palette.push(idx);
      lastIndex = idx;
      lastThread = t;
      toggled = false;
    } else if (cmd === STOP) {
      toggled = !toggled;
      palette.push(toggled ? 0 : lastIndex);
    }
  }
  const colourCount = palette.length;
  const w = new Writer();
  w.u32le(0x74 + colourCount * 8);
  w.u32le(0x14);
  w.ascii(date.padEnd(14, "0").slice(0, 14));
  w.u8(0);
  w.u8(0);
  w.u32le(colourCount);
  let points = 1;
  for (const [, , cmd] of p.stitches) {
    if (cmd === STITCH) points += 1;
    else if (cmd === JUMP) points += 2;
    else if (cmd === TRIM) { if (trims) points += 2 * trimAt; }
    else if (cmd === COLOR_CHANGE || cmd === STOP) points += 2;
    else if (cmd === END) break;
  }
  w.u32le(points);
  const [a, b, c, d] = p.bounds();
  const width = Math.round(c - a), height = Math.round(d - b);
  w.u32le(hoopFor(width, height));
  const hw = Math.round(width / 2), hh = Math.round(height / 2);
  w.u32le(hw); w.u32le(hh); w.u32le(hw); w.u32le(hh);
  edge(w, 550 - hw, 550 - hh);
  edge(w, 250 - hw, 250 - hh);
  edge(w, 700 - hw, 1000 - hh);
  edge(w, 700 - hw, 1000 - hh);
  for (const idx of palette) w.u32le(idx);
  for (let i = 0; i < colourCount; i++) w.u32le(0x0d);
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of p.stitches) {
    const dx = x - xx, dy = y - yy;
    xx = x;
    yy = y;
    if (cmd === STITCH) { w.u8(dx); w.u8(-dy); }
    else if (cmd === COLOR_CHANGE || cmd === STOP) { w.raw([0x80, 0x01]); w.u8(dx); w.u8(-dy); }
    else if (cmd === TRIM) { if (trims) for (let i = 0; i < trimAt; i++) w.raw([0x80, 0x02, 0, 0]); }
    else if (cmd === JUMP) { w.raw([0x80, 0x02]); w.u8(dx); w.u8(-dy); }
    else if (cmd === END) break;
  }
  w.raw([0x80, 0x10]);
  return w.result();
}
