// Remove overlaps (art.js removeOverlaps): fill hidden under a later object is not sewn, 0.5 mm kept under it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { removeOverlaps, coverOf, readArt, artObjects, compileArt } from "../src/art.js";
import { compile } from "../src/engine/compile.js";
import { inside } from "../src/engine/geom.js";
import { geomArea } from "../src/design.js";
import { toGeom } from "../src/paths.js";
import { STITCH } from "../src/engine/pattern.js";

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const area = (shape) => geomArea(toGeom(shape));

test("a fill under a later fill loses the covered ground, less 0.5 mm kept under the top one", () => {
  const back = { type: "fill", color: 1, shape: [sq(0, 0, 200)] }, front = { type: "fill", color: 2, shape: [sq(100, 0, 200)] };
  const [b, f] = removeOverlaps([back, front]);
  assert.deepEqual(f, front); // the top one is as it was
  // 0..105 wide, and the 0.5 mm strips along the top and bottom the shrunk front no longer reaches
  assert.ok(Math.abs(area(b.shape) - (105 * 200 + 2 * 95 * 5)) < 30, `area ${area(b.shape)}`);
  assert.equal(inside(b.shape, [103, 100]), true);
  assert.equal(inside(b.shape, [107, 100]), false);
  // only objects sewn later cover: the other way round the back square is on top and kept whole
  const [f2, b2] = removeOverlaps([front, back]);
  assert.deepEqual(b2, back);
  assert.equal(inside(f2.shape, [150, 100]), false);
});

test("satins take their band less the margin; runs (0.4 mm) take nothing; any colour covers", () => {
  const back = { type: "fill", color: 1, shape: [sq(0, 0, 200)] };
  const satin = { type: "satin", color: 1, center: [[-50, 100], [250, 100]], width: 40 };
  const [b] = removeOverlaps([back, satin]);
  assert.ok(Math.abs(area(b.shape) - (200 * 200 - 200 * 30)) < 50, `area ${area(b.shape)}`); // a 3 mm band out
  assert.equal(inside(b.shape, [100, 84]), true); // 1.6 mm from the centre: under the satin's kept edge
  assert.equal(inside(b.shape, [100, 100]), false);
  const run = { type: "run", color: 2, path: [[-50, 100], [250, 100]] };
  assert.deepEqual(removeOverlaps([back, run])[0], back);
  assert.deepEqual(coverOf(run), []);
});

test("a fill wholly covered is not sewn; a fill with nothing over it is left as it was", () => {
  const small = { type: "fill", color: 1, shape: [sq(50, 50, 20)] }, big = { type: "fill", color: 2, shape: [sq(0, 0, 200)] }, away = { type: "fill", color: 3, shape: [sq(500, 0, 50)] };
  const out = removeOverlaps([small, away, big]);
  assert.equal(out.length, 2);
  assert.equal(out[0], away);
});

test("compiled: the stitches drop, and nothing outside the covered area changes", () => {
  const back = { type: "fill", color: 1, shape: [sq(0, 0, 300)] }, front = { type: "fill", color: 2, shape: [sq(150, 0, 300)] }, apart = { type: "satin", color: 3, center: [[0, 500], [400, 500]], width: 30 };
  const before = compile([back, front, apart]), after = compile(removeOverlaps([back, front, apart]));
  const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH).length;
  assert.ok(sewn(after) < sewn(before) * 0.9, `${sewn(before)} to ${sewn(after)}`);
  // every needle point of the back fill now lies outside the front less the margin
  const blocks = (p) => p.colorBlocks().map((b) => b.filter((s) => s[2] === STITCH));
  const [b0, f0, s0] = blocks(before), [b1, f1, s1] = blocks(after);
  // (the strips along the top and bottom edges, which the shrunk front no longer reaches, are still sewn)
  const stray = b1.filter((s) => s[0] > 155 + 3 && s[1] > 5 + 3 && s[1] < 295 - 3);
  assert.deepEqual(stray, [], "no back stitches under the covered ground");
  // the front fill and the satin elsewhere put the needle in the same places as before (they may start from the
  // other end, as the needle now comes from elsewhere, so the order and the lock stitches can differ)
  const same = (a, b) => { const A = new Set(a.map((s) => `${Math.round(s[0])},${Math.round(s[1])}`)), B = new Set(b.map((s) => `${Math.round(s[0])},${Math.round(s[1])}`)); return [...A].filter((k) => B.has(k)).length / Math.max(A.size, B.size); };
  assert.ok(same(f1, f0) > 0.97, `front ${same(f1, f0)}`);
  assert.ok(same(s1, s0) > 0.97, `satin ${same(s1, s0)}`);
  // the back fill's top rows away from the cover and its edges (x < 100, 2 to 28 mm down) lie where they did
  const rows = (pts) => [...new Set(pts.filter((s) => s[0] < 100 && s[1] > 20 && s[1] < 280).map((s) => Math.round(s[1])))].sort((a, b) => a - b);
  assert.deepEqual(rows(b1), rows(b0));
});

test("artObjects: off by default; the feature test logo sews fewer stitches with it", () => {
  const svg = readFileSync(new URL("../test-files/art/logo-features.svg", import.meta.url), "utf8"), art = readArt(svg);
  assert.deepEqual(artObjects(art, { widthMm: 78 }), artObjects(art, { widthMm: 78, removeOverlaps: false }));
  const off = compileArt({ svg, widthMm: 78 }), on = compileArt({ svg, widthMm: 78, removeOverlaps: true });
  assert.ok(on.count(STITCH) < off.count(STITCH), `${off.count(STITCH)} to ${on.count(STITCH)}`);
});
