// Travel routing: fewer cuts, and travel only over ground that later stitching covers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Zone } from "../src/engine/route.js";
import { compile } from "../src/engine/compile.js";
import { TRIM, COLOR_CHANGE } from "../src/engine/pattern.js";

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circle = (cx, cy, r, n = 64, rev = false) => {
  const a = Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
  return rev ? a.reverse() : a;
};
/** Fill a zone's cells under a rectangle, as if a run will cover it. */
function cover(zone, [x0, y0, x1, y1]) {
  const cells = [];
  for (let x = x0; x <= x1; x += 1) for (let y = y0; y <= y1; y += 1) { const k = zone.cellOf([x, y]); if (k >= 0) cells.push(k); }
  zone.add([...new Set(cells)]);
}

test("a route stays on covered ground and goes round a hole", () => {
  const z = new Zone([0, 0, 400, 400]);
  cover(z, [0, 0, 400, 400]);
  // An uncovered hole in the middle.
  const hole = [];
  for (let x = 120; x <= 280; x++) for (let y = 120; y <= 280; y++) hole.push(z.cellOf([x, y]));
  z.remove([...new Set(hole)]);
  const way = z.route([50, 200], [350, 200]);
  assert.ok(way, "found");
  let prev = [50, 200];
  for (const q of way) {
    assert.ok(z.coveredLine(prev, q), `stitch ${prev} -> ${q} leaves covered ground`);
    assert.ok(Math.hypot(q[0] - prev[0], q[1] - prev[1]) <= 30.01);
    prev = q;
  }
  assert.deepEqual(way[way.length - 1], [350, 200]);
});

test("no covered way: no route", () => {
  const z = new Zone([0, 0, 400, 100]);
  cover(z, [0, 0, 100, 100]);
  cover(z, [300, 0, 400, 100]);
  assert.equal(z.route([50, 50], [350, 50]), null);
});

test("routing cuts less on a fill with holes, and never more", () => {
  const objs = [{ type: "fill", shape: [rect(0, 0, 900, 600), circle(250, 300, 100, 48, true), circle(650, 300, 100, 48, true)], color: 0 }];
  const cut = compile(objs, { route: false }).count(TRIM);
  const routed = compile(objs).count(TRIM);
  assert.ok(routed < cut, `${routed} vs ${cut}`);
  assert.ok(routed <= 2, String(routed));
});

test("a new colour always cuts", () => {
  const p = compile([
    { type: "fill", shape: [rect(0, 0, 200, 200)], color: 0 },
    { type: "fill", shape: [rect(100, 100, 300, 300)], color: 0xff0000 },
  ]);
  assert.equal(p.count(COLOR_CHANGE), 1);
  assert.equal(p.count(TRIM), 2);
});
