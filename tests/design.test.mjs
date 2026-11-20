// Design tools (src/design.js): footprints, group colours, merge threads; and the compile option that sews across
// short gaps (bridge).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { band, footprint, overlaps, geomArea, colourChanges, groupColours, mergeThreads, designItems } from "../src/design.js";
import { readArt, artObjects, compileArt } from "../src/art.js";
import { compile } from "../src/engine/compile.js";
import { TRIM, STITCH } from "../src/engine/pattern.js";

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const fill = (id, color, x, y, s = 100) => ({ index: id, type: "fill", color, shape: [sq(x, y, s)] });
const features = readFileSync(new URL("../test-files/art/logo-features.svg", import.meta.url), "utf8");

test("band: a line's band is its length times its width, plus round ends", () => {
  const a = geomArea(band([[0, 0], [100, 0]], 10));
  assert.ok(a > 1000 && a < 1000 + 100, `area ${a}`); // 100 x 10, and two half-octagons of radius 5
  assert.deepEqual(band([[0, 0]], 0), []);
  // a satin's footprint is its centre line widened by its width
  assert.ok(Math.abs(geomArea(footprint({ type: "satin", center: [[0, 0], [200, 0]], width: 30 })) - 200 * 30) < 700); // and round ends
});

test("footprint: the sample logo's border satin at 78 mm (polygon-clipping could not close its ring) goes through", () => {
  const objs = artObjects(readArt(readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8")), { widthMm: 78 });
  for (const o of objs) assert.ok(geomArea(footprint(o)) > 0, `${o.index} ${o.type}`);
});

test("overlaps: shapes that share ground; touching edges do not count", () => {
  const A = footprint(fill(0, 0, 0, 0)), B = footprint(fill(1, 0, 50, 50)), C = footprint(fill(2, 0, 100, 0)), D = footprint(fill(3, 0, 300, 300));
  assert.equal(overlaps(A, B), true);
  assert.equal(overlaps(A, C), false);
  assert.equal(overlaps(A, D), false);
  // a run across a fill
  assert.equal(overlaps(A, footprint({ type: "run", path: [[-20, 50], [120, 50]] })), true);
});

test("groupColours: objects that do not overlap are grouped by colour", () => {
  const items = designItems([fill(0, 1, 0, 0), fill(1, 2, 200, 0), fill(2, 1, 400, 0), fill(3, 2, 600, 0)]);
  const r = groupColours(items);
  assert.equal(r.before, 3);
  assert.equal(r.after, 1);
  assert.deepEqual(r.order, [0, 2, 1, 3]);
});

test("groupColours: an object never moves past one it overlaps", () => {
  // red under blue under red: no order keeps the layering with fewer changes
  const stack = designItems([fill(0, 1, 0, 0), fill(1, 2, 50, 0), fill(2, 1, 100, 0)]);
  assert.deepEqual(groupColours(stack).order, [0, 1, 2]);
  // the last red overlaps only the first red: it may come up past the blue
  const r = groupColours(designItems([fill(0, 1, 0, 0), fill(1, 2, 300, 0), fill(2, 1, 50, 50)]));
  assert.deepEqual(r.order, [0, 2, 1]);
  assert.equal(r.after, 1);
});

test("groupColours: the feature test logo has fewer changes, and every overlapping pair keeps its order", () => {
  const art = readArt(features), objs = artObjects(art, { widthMm: 80 }), items = designItems(objs);
  const r = groupColours(items);
  assert.equal(r.before, colourChanges(items.map((x) => x.color)));
  assert.ok(r.after < r.before, `${r.before} to ${r.after}`);
  const pos = new Map(r.order.map((id, k) => [id, k]));
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++)
    if (overlaps(items[i].geom, items[j].geom)) assert.ok(pos.get(items[i].id) < pos.get(items[j].id), `${items[i].id} stays under ${items[j].id}`);
  // the new order compiles with as many colour changes as it says
  const p = compileArt({ svg: features, widthMm: 80, order: r.order });
  assert.equal(p.threads.length - 1, r.after);
});

test("mergeThreads: the nearest colours join, the one used less taking the other's", () => {
  const m = mergeThreads([{ color: 0xff0000, weight: 5 }, { color: 0xf00000, weight: 1 }, { color: 0x0000ff, weight: 3 }, { color: 0x0000f0, weight: 4 }], 2);
  assert.equal(m.get(0xf00000), 0xff0000);
  assert.equal(m.get(0x0000ff), 0x0000f0);
  assert.equal(m.size, 2);
  assert.equal(mergeThreads([{ color: 1 }, { color: 2 }], 5).size, 0);
});

const runAt = (x) => ({ type: "run", color: 0, path: [[x, 0], [x + 100, 0]] });
test("bridge: a gap under the setting is sewn across, not cut; longer gaps and other colours still cut", () => {
  const two = [runAt(0), runAt(120)]; // 2 mm apart
  const plain = compile(two), bridged = compile(two, { bridge: 30 });
  assert.equal(plain.count(TRIM), 2);
  assert.equal(bridged.count(TRIM), 1);
  assert.equal(bridged.meta.bridged, 1);
  // every stitch of the bridge is on the straight line between them
  assert.ok(bridged.stitches.filter((s) => s[2] === STITCH).every((s) => s[1] === 0));
  assert.equal(compile([runAt(0), runAt(150)], { bridge: 30 }).count(TRIM), 2); // 5 mm: cut
  assert.equal(compile([runAt(0), { ...runAt(120), color: 0xff0000 }], { bridge: 30 }).meta.bridged, undefined);
  assert.equal(plain.meta.bridged, undefined);
});

test("bridge: compileArt sews across gaps under job.bridge mm, and is off by default", () => {
  // three lines in one thread: the second starts 2 mm on from where the first ends, the third 20 mm on
  const line = (x) => `<path d="M${x} 5h10" fill="none" stroke="#123456" stroke-width="0.3"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="52mm" height="10mm" viewBox="0 0 52 10">${line(0)}${line(12)}${line(42)}</svg>`;
  const off = compileArt({ svg, widthMm: 52 }), on = compileArt({ svg, widthMm: 52, bridge: 3 });
  assert.equal(off.meta.bridged, undefined);
  assert.equal(on.meta.bridged, 1);
  assert.equal(off.count(TRIM) - on.count(TRIM), on.meta.bridged);
});
