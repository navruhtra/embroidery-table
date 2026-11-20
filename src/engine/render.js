// A design as SVG: one polyline per run of stitches, in its thread colour. Jumps and trims break the line.

import { STITCH, COLOR_CHANGE } from "./pattern.js";

/** @param {import('./pattern.js').Pattern} pattern @param {{background?:string, width?:number, strokeMm?:number}} [o] */
export function toSvg(pattern, o = {}) {
  const [a, b, c, d] = pattern.sewnBounds();
  const pad = 20, w = c - a + pad * 2 || 1, h = d - b + pad * 2 || 1;
  const threads = pattern.threadsForBlocks();
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  const lines = [];
  let block = 0, run = [], last = null;
  const flush = () => {
    if (run.length > 1) lines.push(`<polyline fill="none" stroke="${hex(threads[block].color)}" points="${run.join(" ")}"/>`);
    run = [];
  };
  for (const [x, y, cmd] of pattern.stitches) {
    if (cmd === STITCH) {
      if (!run.length && last) run.push(`${last[0] - a + pad},${last[1] - b + pad}`);
      run.push(`${x - a + pad},${y - b + pad}`);
    } else {
      flush();
      if (cmd === COLOR_CHANGE) block++;
    }
    last = cmd === STITCH ? [x, y] : null;
  }
  flush();
  const width = o.width ?? 600;
  const stroke = (o.strokeMm ?? 0.4) * 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${width}" height="${Math.round((width * h) / w)}">` +
    `<rect width="${w}" height="${h}" fill="${o.background ?? "#f4f1ea"}"/>` +
    `<g stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round">${lines.join("")}</g></svg>`;
}
