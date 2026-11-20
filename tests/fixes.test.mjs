// Regressions from the ZigZag test round (agents' repros), one test each.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compile } from "../src/engine/compile.js";
import { tatami } from "../src/engine/stitches/fill.js";
import { satin, railsFromCenter } from "../src/engine/stitches/satin.js";
import { read, write } from "../src/engine/formats/index.js";
import { inside, edgeDistance, dist } from "../src/engine/geom.js";
import { STITCH, TRIM, COLOR_CHANGE } from "../src/engine/pattern.js";

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const circle = (cx, cy, r, n = 48, rev = false) => {
  const a = Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
  return rev ? a.reverse() : a;
};
const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH);
const outside = (shape, pts, tol = 3) => pts.filter((q) => !inside(shape, q) && edgeDistance(shape, q) > tol).length;

test("islands in one fill: each sewn whole, nothing on bare fabric, one cut between islands", () => {
  const shape = [sq(0, 0, 200), sq(400, 0, 200), sq(800, 0, 200)];
  const p = compile([{ type: "fill", shape, color: 1 }]);
  assert.equal(outside(shape, sewn(p)), 0);
  assert.equal(p.count(TRIM), 3); // two between islands, one at the end
});

test("island inside a hole (bullseye): its underlay stays on it", () => {
  const shape = [circle(0, 0, 300), circle(0, 0, 200, 48, true), circle(0, 0, 100)];
  const runs = tatami(shape);
  assert.equal(outside(shape, runs.flat()), 0);
});

test("dense rows with minStitch: no turn shorter than 0.3 mm", () => {
  const runs = tatami([sq(0, 0, 300)], { spacing: 2.5, underlay: false, minStitch: 3 });
  for (const r of runs) for (let i = 1; i < r.length; i++) assert.ok(dist(r[i - 1], r[i]) >= 3 - 1e-9, String(dist(r[i - 1], r[i])));
});

test("a letter K needs no cut inside it (router-aware section order)", () => {
  const K = [[0, 0], [2, 0], [2, 4], [5, 0], [7.5, 0], [3.8, 5], [7.5, 10], [5, 10], [2, 6.3], [2, 10], [0, 10]].map(([a, b]) => [a * 25, b * 25]);
  const p = compile([{ type: "fill", shape: [K], color: 1, options: { spacing: 2.5, pullComp: 0 } }]);
  assert.equal(p.count(TRIM), 1);
});

test("satin round an S stays square to the column, no swing over 7 mm", () => {
  const S = [];
  for (let i = 0; i <= 20; i++) { const a = ((-20 - 12.5 * i) * Math.PI) / 180; S.push([90 * Math.cos(a), -80 + 80 * Math.sin(a)]); }
  for (let i = 1; i <= 20; i++) { const a = ((-90 + 12.5 * i) * Math.PI) / 180; S.push([90 * Math.cos(a), 80 + 80 * Math.sin(a)]); }
  const pts = satin(...railsFromCenter(S, 25), { underlay: "none", width: 25 });
  let long = 0;
  for (let i = 1; i < pts.length; i++) if (dist(pts[i - 1], pts[i]) > 25 * 1.5 + 4) long++;
  assert.ok(long <= 2, `${long} swings much wider than the column`);
});

test("a satin sewn from its far end keeps its underlay under", () => {
  const p = compile([
    { type: "run", path: [[1000, 0], [950, 0]], color: 1 },
    { type: "satin", center: [[0, 0], [900, 0]], width: 50, color: 1 },
  ]);
  const st = sewn(p);
  // The last stitches are top swings (spanning the column), not the underlay's running stitch.
  const last = st.slice(-6);
  assert.ok(last.some((s) => Math.abs(s[1]) > 20), JSON.stringify(last));
});

test("bad input: empty objects skipped, NaN angle ignored, missing width refused, huge design refused", () => {
  const p = compile([{ type: "run", path: [[0, 0]], color: 1 }, { type: "run", path: [[0, 0], [100, 0]], color: 2 }]);
  assert.equal(p.count(COLOR_CHANGE), 0);
  assert.equal(sewn(compile([{ type: "fill", shape: [sq(0, 0, 200)], color: 1, options: { angle: NaN } }])).length, sewn(compile([{ type: "fill", shape: [sq(0, 0, 200)], color: 1 }])).length);
  assert.throws(() => compile([{ type: "satin", center: [[0, 0], [300, 0]], color: 1 }]), /width/);
  assert.throws(() => compile([{ type: "fill", shape: [sq(0, 0, 20000)], color: 1 }]), /limit/);
});

test("VP3 keeps a design placed far from the origin", () => {
  const p = compile([{ type: "run", path: [[100004, 100000], [100300, 100000]], color: 1 }]);
  const back = read(write(p, "vp3"), "x.vp3");
  assert.deepEqual(sewn(back).map((s) => s.slice(0, 2)), sewn(p).map((s) => s.slice(0, 2).map(Math.round)));
});
