// Bernina / Melco INF: the thread colours that go beside an EXP file (EXP itself has none). Big-endian: 1, 8, the
// byte length of what follows, the thread count, then per thread a record: length, index, R G B, needle number,
// description and chart as zero-ended text.
//
// Ported from pyembroidery 1.5.1 InfWriter.py (MIT, github.com/EmbroidePy/pyembroidery).

import { Writer } from "../bytes.js";

/** @param {import('../pattern.js').Pattern} pattern */
export function writeInf(pattern) {
  const threads = pattern.threadsForBlocks();
  const w = new Writer();
  w.u32be(1);
  w.u32be(8);
  const at = w.tell();
  w.u32be(0);
  w.u32be(threads.length);
  threads.forEach((t, i) => {
    const details = t.description ?? "Unknown", chart = t.chart ?? t.brand ?? "Unknown";
    const d = new TextEncoder().encode(details), c = new TextEncoder().encode(chart);
    w.u16be(11 + d.length + c.length);
    w.u16be(i);
    w.u8((t.color >> 16) & 255);
    w.u8((t.color >> 8) & 255);
    w.u8(t.color & 255);
    w.u16be(i + 1);
    w.raw(d);
    w.u8(0);
    w.raw(c);
    w.u8(0);
  });
  const here = w.tell();
  w.seek(at);
  w.u32be(here - at - 4);
  w.seek(here);
  return w.result();
}
