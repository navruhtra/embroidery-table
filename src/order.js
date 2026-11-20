// Sewing order on the canvas: a number where each object starts, and the design's first and last stitches.
import { STITCH, COLOR_CHANGE } from "./engine/pattern.js";

/**
 * Where each object starts, numbered as in Layers: the first place each object's stitches start (an outline sewn
 * as several rings is one object), in sewing order.
 * @param {{index: number|null, first: number[]}[]} sewn compile's meta.objects
 * @param {number[]} order the Layers order (numbers count from 1 down this list)
 * @returns {{index: number, n: number, at: number[]}[]}
 */
export function orderLabels(sewn, order) {
  const seen = new Set(), out = [];
  for (const s of sewn ?? []) {
    if (s?.index == null || seen.has(s.index) || !Array.isArray(s.first)) continue;
    seen.add(s.index);
    const k = order.indexOf(s.index);
    out.push({ index: s.index, n: k < 0 ? out.length + 1 : k + 1, at: s.first });
  }
  return out;
}

/** For a stitch file (no objects): where each colour block starts, numbered from 1. */
export function blockLabels(stitches) {
  const out = [];
  let want = true;
  for (const [x, y, c] of stitches) {
    if (c === COLOR_CHANGE) want = true;
    else if (c === STITCH && want) { out.push({ index: out.length, n: out.length + 1, at: [x, y] }); want = false; }
  }
  return out;
}

/** The design's first and last needle points, or null when nothing is sewn. */
export function designEnds(stitches) {
  let first = null, last = null;
  for (const [x, y, c] of stitches) if (c === STITCH) { last = [x, y]; first ??= last; }
  return first ? { first, last } : null;
}
