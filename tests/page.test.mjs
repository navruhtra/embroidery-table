// The page's art step (src/art.js) and its site copy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, compileArt, scaleObjects } from "../src/art.js";
import { analyze } from "../src/engine/stats.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");

test("readArt: the drawn size and object counts of the sample", () => {
  const a = readArt(svg);
  assert.equal(Math.round(a.widthMm), 78);
  assert.equal(Math.round(a.heightMm), 58);
  assert.deepEqual(a.counts, { fill: 6, satin: 2, run: 2 });
});

test("compileArt: stitched at the width asked, aspect kept", () => {
  for (const w of [40, 80, 120]) {
    const s = analyze(compileArt({ svg, widthMm: w }));
    assert.ok(Math.abs(s.widthMm - w) < 1.5, `${w} mm asked, ${s.widthMm} sewn`);
    assert.ok(Math.abs(s.heightMm / s.widthMm - 58.4 / 78.4) < 0.03);
  }
});

test("scaleObjects: satin width scales with the art", () => {
  const [o] = scaleObjects([{ type: "satin", center: [[10, 10], [110, 10]], width: 30, color: 0 }], 2, 10, 10);
  assert.deepEqual(o.center, [[0, 0], [200, 0]]);
  assert.equal(o.width, 60);
});

test("readArt: art with nothing to sew is refused", () => {
  assert.throws(() => readArt('<svg xmlns="http://www.w3.org/2000/svg" width="10mm" height="10mm"><text>Hi</text></svg>'), /no shapes/);
});

import { artObjects } from "../src/art.js";
const art = readArt(svg);
const size = (objs) => { const p = objs.flatMap((o) => (o.type === "fill" ? o.shape.flat() : o.center ?? o.path)); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };

test("edits: hidden objects are left out, order is kept", () => {
  const all = artObjects(art, { widthMm: 78 });
  assert.equal(all.length, 10);
  const some = artObjects(art, { widthMm: 78, edits: { 0: { hidden: true } }, order: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });
  assert.deepEqual(some.map((o) => o.index), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test("edits: a fill sewn as an outline is one running stitch per ring, closed", () => {
  const i = art.objects.findIndex((o) => o.type === "fill" && o.shape.length > 1);
  const out = artObjects(art, { edits: { [i]: { kind: "outline" } } }).filter((o) => o.index === i);
  assert.equal(out.length, art.objects[i].shape.length);
  for (const r of out) { assert.equal(r.type, "run"); assert.deepEqual(r.path[0], r.path[r.path.length - 1]); }
});

test("edits: settings in mm reach the engine in 0.1 mm; a stroke can be a satin of a set width", () => {
  const f = art.objects.findIndex((o) => o.type === "fill"), r = art.objects.findIndex((o) => o.type === "run");
  const objs = artObjects(art, { edits: { [f]: { settings: { angle: 45, spacing: 0.5 } }, [r]: { kind: "satin", settings: { width: 3 } } } });
  const fo = objs.find((o) => o.index === f), ro = objs.find((o) => o.index === r);
  assert.equal(fo.options.angle, 45); assert.equal(fo.options.spacing, 5);
  assert.equal(ro.type, "satin"); assert.equal(ro.width, 30);
});

test("turn and mirror: a quarter turn swaps width and height; the width asked is the turned width", () => {
  const [w, h] = size(artObjects(art, { widthMm: 60, turn: 90 }));
  const [w0, h0] = size(artObjects(art, { widthMm: 60 }));
  assert.ok(h > w && h0 < w0);
  const m = artObjects(art, { widthMm: 60, mirror: true }), n = artObjects(art, { widthMm: 60 });
  assert.notDeepEqual(m[2].shape[0][0], n[2].shape[0][0]);
  assert.ok(compileArt({ svg, widthMm: 60, turn: 270, mirror: true }).stitches.length > 1000);
});

import { apply, compose } from "../src/art.js";
test("transform: an object's own matrix moves, scales and turns it after the size is set", () => {
  const f = art.objects.findIndex((o) => o.type === "fill"), s = art.objects.findIndex((o) => o.type === "satin");
  const base = artObjects(art, { widthMm: 78 }), moved = artObjects(art, { widthMm: 78, edits: { [f]: { m: [1, 0, 0, 1, 100, 50] } } });
  const p0 = base.find((o) => o.index === f).shape[0][0], p1 = moved.find((o) => o.index === f).shape[0][0];
  assert.deepEqual([Math.round(p1[0] - p0[0]), Math.round(p1[1] - p0[1])], [100, 50]);
  // the others do not move or rescale
  assert.deepEqual(moved.find((o) => o.index === s).center, base.find((o) => o.index === s).center);
  // turning a fill turns its rows; a satin scaled 2x is twice as wide
  const t = Math.PI / 6, rot = [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0];
  assert.equal(artObjects(art, { edits: { [f]: { m: rot } } }).find((o) => o.index === f).options.angle, 30);
  assert.equal(artObjects(art, { edits: { [s]: { m: [2, 0, 0, 2, 0, 0] } } }).find((o) => o.index === s).width, 2 * base.find((o) => o.index === s).width);
  // a flat (zero-area) matrix is ignored
  assert.deepEqual(artObjects(art, { widthMm: 78, edits: { [f]: { m: [0, 0, 0, 0, 0, 0] } } }).find((o) => o.index === f).shape, base.find((o) => o.index === f).shape);
  assert.deepEqual(apply(compose([1, 0, 0, 1, 5, 0], [2, 0, 0, 2, 0, 0]), [1, 1]), [7, 2]);
});
