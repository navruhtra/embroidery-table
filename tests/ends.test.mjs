// Start and end points, reverse, trim and stop after an object (compile.js, art.js sewingOptions).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile, ringFrom } from "../src/engine/compile.js";
import { STITCH, TRIM, STOP } from "../src/engine/pattern.js";
import { readArt, artObjects, compileArt, sewingOptions, placement, apply } from "../src/art.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH);
const ends = (p) => { const s = sewn(p); return [s[0], s[s.length - 1]]; };
const line = [[0, 0], [300, 0], [300, 200]];
const ring = [[0, 0], [400, 0], [400, 300], [0, 300], [0, 0]];
const rect = [[[0, 0], [300, 0], [300, 200], [0, 200], [0, 0]]];

test("ringFrom: a closed line starts at the point on it nearest p, every corner kept", () => {
  const r = ringFrom(ring, [250, 320]);
  assert.deepEqual(r[0], [250, 300]);
  assert.deepEqual(r[r.length - 1], [250, 300]);
  assert.deepEqual(r.slice(1, -1), [[0, 300], [0, 0], [400, 0], [400, 300]]);
  assert.deepEqual(ringFrom(ring, [0, 0])[0], [0, 0]);
});

test("a run: start and end choose its direction; reverse sews it from its drawn end", () => {
  const run = (o) => compile([{ type: "run", path: line, color: 0, ...o }]);
  let [a, b] = ends(run({ start: [300, 210] }));
  assert.ok(d(a, [300, 200]) < 1 && d(b, [0, 0]) < 1);
  [a, b] = ends(run({ end: [-10, 0] }));
  assert.ok(d(a, [300, 200]) < 1 && d(b, [0, 0]) < 1, "end near the first point: sewn backward");
  [a, b] = ends(run({ end: [300, 300] }));
  assert.ok(d(a, [0, 0]) < 1 && d(b, [300, 200]) < 1);
  [a, b] = ends(run({ reverse: true }));
  assert.ok(d(a, [300, 200]) < 1 && d(b, [0, 0]) < 1);
  // start and end win over reverse on an open line
  [a] = ends(run({ reverse: true, start: [-5, 0] }));
  assert.ok(d(a, [0, 0]) < 1);
});

test("a closed run starts and ends at its start point; reverse goes round the other way", () => {
  const p = compile([{ type: "run", path: ring, color: 0, start: [410, 150] }]);
  const [a, b] = ends(p), s = sewn(p);
  assert.ok(d(a, [400, 150]) < 1 && d(b, [400, 150]) < 1, `${a} ${b}`);
  // forward: the ring as drawn goes down the right side (y grows) from (400, 150) toward (400, 300)
  const fwd = s.find((q) => d(q, a) > 15);
  assert.ok(fwd[1] > 150);
  const r = sewn(compile([{ type: "run", path: ring, color: 0, start: [410, 150], reverse: true }]));
  assert.ok(r.find((q) => d(q, r[0]) > 15)[1] < 150);
});

test("a satin round a closed line starts at the start point", () => {
  const p = compile([{ type: "satin", center: ring, width: 30, color: 0, start: [200, -10], options: { underlay: "none" } }]);
  const [a] = ends(p);
  assert.ok(d(a, [200, 0]) < 25, `${a}`);
});

test("a fill: its first stitch nearest the start point, its last nearer the end point than without it", () => {
  for (const [start, end] of [[[300, 200], [0, 0]], [[0, 0], [300, 200]], [[300, 0], [0, 200]]]) {
    const [a] = ends(compile([{ type: "fill", shape: rect, color: 0, start }]));
    assert.ok(d(a, start) < 15, `start ${start}: ${a}`); // the edge walk is 0.8 mm inside
    const free = ends(compile([{ type: "fill", shape: rect, color: 0 }]))[1];
    const [, b] = ends(compile([{ type: "fill", shape: rect, color: 0, start, end }]));
    assert.ok(d(b, end) <= d(free, end) + 1e-6, `end ${end}: ${b} (free ${free})`);
    assert.ok(d(b, end) < 310, `end ${end}: ${b}`);
  }
  // with an island each side, the end point picks the island sewn last; where both points are on one island, the start wins
  const two = [[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]], [[500, 0], [600, 0], [600, 100], [500, 100], [500, 0]]];
  const [a, b] = ends(compile([{ type: "fill", shape: two, color: 0, start: [600, 50], end: [600, 50] }]));
  assert.ok(a[0] > 400 && b[0] < 200, `${a} ${b}`);
  const [, b2] = ends(compile([{ type: "fill", shape: two, color: 0, end: [0, 50] }]));
  assert.ok(b2[0] < 200, `${b2}`);
  const [, b3] = ends(compile([{ type: "fill", shape: two, color: 0, end: [600, 50] }]));
  assert.ok(b3[0] > 400, `${b3}`);
  const [c, e] = ends(compile([{ type: "fill", shape: two, color: 0, start: [600, 50], end: [0, 50] }]));
  assert.ok(c[0] > 400 && e[0] < 200, `${c} ${e}`);
});

test("trim after and stop after: a cut, and a stop for the operator", () => {
  // a fill, then a bigger one over it: the needle travels hidden from one to the other, no cut
  const objs = [{ type: "fill", shape: rect, color: 0 }, { type: "fill", shape: [[[-100, -100], [400, -100], [400, 300], [-100, 300], [-100, -100]]], color: 0 }];
  const count = (p, c) => p.stitches.filter((s) => s[2] === c).length;
  assert.equal(count(compile(objs), TRIM), 1); // the last one only
  assert.equal(count(compile([{ ...objs[0], trimAfter: true }, objs[1]]), TRIM), 2);
  const st = compile([{ ...objs[0], stopAfter: true }, objs[1]]);
  assert.equal(count(st, STOP), 1);
  assert.equal(count(st, TRIM), 2);
});

test("compile records where each object starts and ends (meta.objects)", () => {
  const p = compile([{ type: "run", path: line, color: 0, index: 7 }, { type: "run", path: ring, color: 0, index: 9 }]);
  assert.deepEqual(p.meta.objects.map((x) => x.index), [7, 9]);
  const [a, b] = ends(p);
  assert.deepEqual(p.meta.objects[0].first, a.slice(0, 2));
  assert.deepEqual(p.meta.objects[1].last, b.slice(0, 2));
});

test("meta.objects: an object's first stitch is its own, not the hidden travel to it", () => {
  const big = [[[-100, -100], [400, -100], [400, 300], [-100, 300], [-100, -100]]];
  const p = compile([{ type: "fill", shape: rect, color: 0, index: 0 }, { type: "fill", shape: big, color: 0, index: 1 }]);
  assert.equal(p.stitches.filter((s) => s[2] === TRIM).length, 1, "travel between them is hidden");
  const b = p.meta.objects[1].first, onEdge = Math.min(Math.abs(b[0] + 100), Math.abs(b[0] - 400), Math.abs(b[1] + 100), Math.abs(b[1] - 300));
  assert.ok(onEdge < 15, `${b} starts the bigger fill's edge walk`);
  assert.notDeepEqual(b, p.meta.objects[0].last);
});

test("sewingOptions: edits reach the engine objects; start and end placed from the art's coordinates", () => {
  const objs = [{ type: "run", path: line }, { type: "run", path: ring }];
  assert.equal(sewingOptions(objs, {}), objs);
  const out = sewingOptions(objs, { start: [1, 2], end: [3, 4], reverse: true, trimAfter: true, stopAfter: true }, [2, 0, 0, 2, 10, 0]);
  assert.deepEqual(out[0].start, [12, 4]);
  assert.deepEqual(out[1].end, [16, 8]);
  assert.ok(out.every((x) => x.reverse));
  assert.ok(!out[0].trimAfter && out[1].trimAfter && out[1].stopAfter);
  assert.equal(objs[0].start, undefined); // not changed in place

  const art = readArt(svg), i = art.objects.findIndex((o) => o.type === "run");
  const o = { widthMm: 78, turn: 90, edits: { [i]: { start: art.objects[i].path.at(-1), trimAfter: true, m: [1, 0, 0, 1, 30, 0] } } };
  const run = artObjects(art, o).find((x) => x.index === i);
  assert.deepEqual(run.start, apply(placement(art, o, i), art.objects[i].path.at(-1)));
  assert.ok(run.trimAfter);
  const p = compileArt({ svg, ...o });
  const at = p.meta.objects.find((x) => x.index === i);
  assert.ok(d(at.first, run.path.at(-1)) < 1, "sewn from its drawn end");
});
