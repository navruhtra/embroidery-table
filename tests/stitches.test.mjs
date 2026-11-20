// Stitch types, checked by geometry: where the needle goes, how far apart, and what it covers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runStitch } from "../src/engine/stitches/run.js";
import { tatami, FILL_DEFAULTS } from "../src/engine/stitches/fill.js";
import { satin, railsFromCenter } from "../src/engine/stitches/satin.js";
import { compile } from "../src/engine/compile.js";
import { inside, edgeDistance, dist, segDist, insetRing } from "../src/engine/geom.js";
import { read, write, FORMATS } from "../src/engine/formats/index.js";
import { analyze } from "../src/engine/stats.js";
import { STITCH, TRIM, COLOR_CHANGE } from "../src/engine/pattern.js";

const circle = (cx, cy, r, n = 72, rev = false) => {
  const a = Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
  return rev ? a.reverse() : a;
};
const star = (cx, cy, R, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
const steps = (pts) => pts.slice(1).map((p, i) => dist(pts[i], p));

test("inset moves inward for either winding, and outward for a negative distance", () => {
  const sq = [[0, 0], [100, 0], [100, 100], [0, 100]];
  for (const r of [sq, sq.slice().reverse()]) {
    assert.ok(insetRing(r, 10).every((p) => inside([r], p)));
    assert.ok(insetRing(r, -10).every((p) => !inside([r], p)));
  }
});

test("run: stitches about the set length, the path's end reached, corners kept", () => {
  const path = [[0, 0], [100, 0], [100, 100]];
  const pts = runStitch(path, { length: 25 });
  assert.deepEqual(pts[pts.length - 1], [100, 100]);
  assert.ok(pts.some((p) => dist(p, [100, 0]) < 0.01), "corner");
  for (const d of steps(pts)) assert.ok(d >= 20 && d <= 30, String(d));
  // A smooth curve of many tiny segments is not turned into tiny stitches.
  const arc = Array.from({ length: 200 }, (_, i) => [300 * Math.cos(i / 400), 300 * Math.sin(i / 400)]);
  for (const d of steps(runStitch(arc, { length: 25 }))) assert.ok(d >= 20, String(d));
});

test("triple run sews each stitch forward, back, forward", () => {
  const pts = runStitch([[0, 0], [50, 0]], { length: 25, triple: true });
  assert.deepEqual(pts.map((p) => Math.round(p[0])), [0, 25, 0, 25, 50, 25, 50]);
});

for (const [name, shape, angle] of [
  ["square", [[[0, 0], [400, 0], [400, 300], [0, 300]]], 0],
  ["star (concave), 30°", [star(300, 300, 250, 100)], 30],
  ["ring (hole), -45°", [circle(300, 300, 230), circle(300, 300, 110, 72, true)], -45],
]) {
  test(`fill ${name}: needle stays on the shape, rows cover it, the hole stays empty`, () => {
    const runs = tatami(shape, { angle });
    const pts = runs.flat();
    // Every penetration is inside, or within pull compensation (plus rounding) of the edge.
    for (const p of pts) assert.ok(inside(shape, p) || edgeDistance(shape, p) <= FILL_DEFAULTS.pullComp + 0.5, `outside at ${p}`);
    // Coverage: every point at least 1 mm inside the shape is within one row spacing of a sewn top stitch.
    const top = tatami(shape, { angle, underlay: false });
    const segs = top.flatMap((r) => r.slice(1).map((p, i) => [r[i], p]));
    const xs = shape.flat().map((p) => p[0]), ys = shape.flat().map((p) => p[1]);
    let checked = 0;
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 7)
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += 7) {
        if (!inside(shape, [x, y]) || edgeDistance(shape, [x, y]) < 10) continue;
        checked++;
        const near = segs.some(([a, b]) => segDist([x, y], a, b) <= FILL_DEFAULTS.spacing);
        assert.ok(near, `gap at ${x},${y}`);
      }
    assert.ok(checked > 100);
    // Top stitches: no longer than a stitch plus the row link limit.
    for (const r of top) for (const d of steps(r)) assert.ok(d <= FILL_DEFAULTS.length + 1, `stitch ${d}`);
  });
}

test("satin: swings land on the rails (plus pull compensation), 0.4 mm apart along each rail", () => {
  const [a, b] = railsFromCenter([[0, 0], [400, 0]], 40);
  const pts = satin(a, b, { underlay: "none" });
  const ys = pts.map((p) => Math.round(p[1] * 10) / 10);
  assert.ok(ys.every((y) => Math.abs(Math.abs(y) - 22) < 0.01), "rails at ±2 mm + 0.2 mm");
  const topSide = pts.filter((p) => p[1] > 0).map((p) => p[0]);
  for (const d of steps(topSide.map((x) => [x, 0]))) assert.ok(Math.abs(d - 4) < 0.6, String(d));
});

test("satin wider than 7 mm is split: no stitch longer than 7 mm", () => {
  const [a, b] = railsFromCenter([[0, 0], [300, 0]], 120);
  const pts = satin(a, b);
  for (const d of steps(pts)) assert.ok(d <= 70.5, String(d));
});

test("satin underlay: auto picks none, centre, contour, contour + zigzag by width", () => {
  const count = (w) => satin(...railsFromCenter([[0, 0], [300, 0]], w), { underlay: "auto" }).length - satin(...railsFromCenter([[0, 0], [300, 0]], w), { underlay: "none" }).length;
  assert.equal(count(10), 0);
  assert.ok(count(30) > 0);
  assert.ok(count(60) > count(30) * 0.9);
  assert.ok(count(90) > count(60));
});

test("compile: colours, cuts and lock stitches; every format writes it and reads it back", () => {
  const p = compile([
    { type: "fill", shape: [star(300, 300, 250, 100)], color: 0x0b3162 },
    { type: "satin", center: [...circle(300, 300, 280, 120), circle(300, 300, 280, 120)[0]], width: 40, color: 0xb41943 },
    { type: "run", path: [[0, 700], [600, 700]], color: 0xb41943 },
  ]);
  assert.equal(p.count(COLOR_CHANGE), 1);
  assert.deepEqual(p.threads.map((t) => t.color), [0x0b3162, 0xb41943]);
  assert.ok(p.count(TRIM) >= 2);
  const s = analyze(p);
  assert.deepEqual(s.checks.map((c) => c.id), []);
  for (const f of Object.keys(FORMATS)) {
    const back = read(write(p, f), `x.${f}`);
    assert.ok(back.count(STITCH) >= p.count(STITCH) - 2, f);
  }
});
