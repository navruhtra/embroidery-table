// Tajima DST: the industry's common format.
//
// A 512-byte ASCII header (LA name, ST stitch count, CO colour changes, +X/-X/+Y/-Y extents, AX/AY end point,
// MX/MY, PD), 0x1A, spaces to 512. Then 3-byte records in balanced ternary: each byte carries ±1, ±9 (b0),
// ±3, ±27 (b1) and ±81 (b2) for x and y, so one record moves at most ±121 (12.1 mm). The low two bits of b2
// are always set. b2 & 0xF3 == 0xF3 ends the design; 0xC3 is a colour change; 0x83 a jump. DST has no trim
// command: machines cut on a run of jumps, so three jumps that cancel out are written for a trim, and a run of
// three or more jumps is read as a trim. Y is up in DST.
//
// Ported from pyembroidery 1.5.1 DstReader.py / DstWriter.py (MIT, github.com/EmbroidePy/pyembroidery).

import { Reader, Writer } from "../bytes.js";
import { Pattern, interpolateTrims, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "../pattern.js";
import { prepare } from "../prepare.js";

export const MAX_STEP = 121;
const bit = (b, n) => (b >> n) & 1;

function decodeDx(b0, b1, b2) {
  return 81 * (bit(b2, 2) - bit(b2, 3)) + 27 * (bit(b1, 2) - bit(b1, 3)) + 9 * (bit(b0, 2) - bit(b0, 3)) + 3 * (bit(b1, 0) - bit(b1, 1)) + (bit(b0, 0) - bit(b0, 1));
}
function decodeDy(b0, b1, b2) {
  const y = 81 * (bit(b2, 5) - bit(b2, 4)) + 27 * (bit(b1, 5) - bit(b1, 4)) + 9 * (bit(b0, 5) - bit(b0, 4)) + 3 * (bit(b1, 7) - bit(b1, 6)) + (bit(b0, 7) - bit(b0, 6));
  return -y;
}

/** @param {Uint8Array} bytes @param {{trimAt?:number}} [opts] */
export function readDst(bytes, opts = {}) {
  const p = new Pattern();
  const r = new Reader(bytes);
  const header = r.ascii(Math.min(512, bytes.length));
  for (const line of header.split(/[\r\n]/)) {
    const m = /^([A-Z+-]{2}):(.*)$/.exec(line.trim());
    if (!m) continue;
    const [, key, value] = m;
    if (key === "LA") p.meta.name = value.trim();
    else if (key === "TC") {
      const [hex, description, catalog] = value.split(",").map((v) => v.trim());
      const c = parseInt((hex || "").replace("#", ""), 16);
      if (!Number.isNaN(c)) p.threads.push({ color: c, description, catalog });
    } else p.meta[key] = value.trim();
  }
  r.seek(512);
  let sequin = false;
  while (r.left >= 3) {
    const b0 = r.u8(), b1 = r.u8(), b2 = r.u8();
    const dx = decodeDx(b0, b1, b2), dy = decodeDy(b0, b1, b2);
    if ((b2 & 0xf3) === 0xf3) break;
    else if ((b2 & 0xc3) === 0xc3) p.colorChange(dx, dy);
    else if ((b2 & 0x43) === 0x43) sequin = !sequin; // sequin mode toggle: no movement kept
    else if ((b2 & 0x83) === 0x83) p.move(dx, dy);
    else p.stitch(dx, dy);
  }
  p.end();
  return interpolateTrims(p, opts.trimAt ?? 3, opts.trimDistance ?? null);
}

function encode(x, y, cmd) {
  y = -y;
  let b0 = 0, b1 = 0, b2 = 0;
  if (cmd === COLOR_CHANGE || cmd === STOP) return [0, 0, 0xc3];
  if (cmd === END) return [0, 0, 0xf3];
  if (cmd === JUMP) b2 |= 0x80;
  b2 |= 0x03;
  // Balanced ternary, largest digit first: 81, 27, 9, 3, 1 (thresholds 40, 13, 4, 1, 0).
  if (x > 40) { b2 |= 1 << 2; x -= 81; }
  if (x < -40) { b2 |= 1 << 3; x += 81; }
  if (x > 13) { b1 |= 1 << 2; x -= 27; }
  if (x < -13) { b1 |= 1 << 3; x += 27; }
  if (x > 4) { b0 |= 1 << 2; x -= 9; }
  if (x < -4) { b0 |= 1 << 3; x += 9; }
  if (x > 1) { b1 |= 1 << 0; x -= 3; }
  if (x < -1) { b1 |= 1 << 1; x += 3; }
  if (x > 0) { b0 |= 1 << 0; x -= 1; }
  if (x < 0) { b0 |= 1 << 1; x += 1; }
  if (y > 40) { b2 |= 1 << 5; y -= 81; }
  if (y < -40) { b2 |= 1 << 4; y += 81; }
  if (y > 13) { b1 |= 1 << 5; y -= 27; }
  if (y < -13) { b1 |= 1 << 4; y += 27; }
  if (y > 4) { b0 |= 1 << 5; y -= 9; }
  if (y < -4) { b0 |= 1 << 4; y += 9; }
  if (y > 1) { b1 |= 1 << 7; y -= 3; }
  if (y < -1) { b1 |= 1 << 6; y += 3; }
  if (y > 0) { b0 |= 1 << 7; y -= 1; }
  if (y < 0) { b0 |= 1 << 6; y += 1; }
  if (x !== 0 || y !== 0) throw new Error("DST step exceeds 121");
  return [b0, b1, b2];
}

const pad = (s, n, left = false) => (left ? String(s).padStart(n) : String(s).padEnd(n));

/** @param {Pattern} pattern @param {{trimAt?:number, extendedHeader?:boolean}} [opts] */
export function writeDst(pattern, opts = {}) {
  const trimAt = opts.trimAt ?? 3;
  const p = prepare(pattern, { maxStitch: MAX_STEP, maxJump: MAX_STEP });
  const w = new Writer();
  const [minX, minY, maxX, maxY] = p.bounds();
  const name = (p.meta.name ?? "Untitled").slice(0, 16);
  const stitchCount = p.stitches.length - 1; // pyembroidery: commands, less the END
  w.ascii(`LA:${pad(name, 16)}\r`);
  w.ascii(`ST:${pad(stitchCount, 7, true)}\r`);
  w.ascii(`CO:${pad(p.count(COLOR_CHANGE), 3, true)}\r`);
  w.ascii(`+X:${pad(Math.abs(maxX), 5, true)}\r`);
  w.ascii(`-X:${pad(Math.abs(minX), 5, true)}\r`);
  w.ascii(`+Y:${pad(Math.abs(maxY), 5, true)}\r`);
  w.ascii(`-Y:${pad(Math.abs(minY), 5, true)}\r`);
  const last = p.stitches[p.stitches.length - 1];
  const ax = last ? last[0] : 0, ay = last ? -last[1] : 0;
  w.ascii(`AX:${ax >= 0 ? "+" : "-"}${pad(Math.abs(ax), 5, true)}\r`);
  w.ascii(`AY:${ay >= 0 ? "+" : "-"}${pad(Math.abs(ay), 5, true)}\r`);
  w.ascii(`MX:+${pad(0, 5, true)}\r`);
  w.ascii(`MY:+${pad(0, 5, true)}\r`);
  w.ascii(`PD:${pad("******", 6, true)}\r`);
  if (opts.extendedHeader) {
    for (const t of p.threadsForBlocks()) {
      w.ascii(`TC:#${t.color.toString(16).padStart(6, "0")},${t.description ?? ""},${t.catalog ?? ""}\r`);
    }
  }
  w.u8(0x1a);
  while (w.tell() < 512) w.u8(0x20);
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of p.stitches) {
    const dx = x - xx, dy = y - yy;
    xx = x;
    yy = y;
    if (cmd === TRIM) {
      // A cut is a run of jumps that ends where it started: +2, then -4 / +4 alternating, then the remainder.
      let delta = -4;
      w.raw(encode(-delta / 2, -delta / 2, JUMP));
      for (let i = 1; i < trimAt - 1; i++) {
        w.raw(encode(delta, delta, JUMP));
        delta = -delta;
      }
      w.raw(encode(delta / 2, delta / 2, JUMP));
      continue;
    }
    w.raw(encode(dx, dy, cmd));
  }
  return w.result();
}
