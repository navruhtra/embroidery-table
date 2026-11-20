// Direct selection in src/art.js: single points of an outline moved, kept in the art's coordinates.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, artObjects, movePoints, linesOf, placement, invert, apply, compose, IDENTITY } from "../src/art.js";

const art = readArt(readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8"));
const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

test("movePoints: one point moves, the rest stay; a closed ring's ends move together; bad keys are ignored", () => {
  const sq = { type: "fill", shape: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]], color: 0 };
  const m = movePoints(sq, { "0.2": [20, 20], "0.0": [-5, -5], "3.9": [1, 1], "0.1": ["x", 1] });
  assert.deepEqual(m.shape[0], [[-5, -5], [10, 0], [20, 20], [0, 10], [-5, -5]]);
  assert.deepEqual(sq.shape[0][2], [10, 10]); // the art itself is not changed
  assert.equal(movePoints(sq, null), sq);
  const run = movePoints({ type: "run", path: [[0, 0], [5, 5]], color: 0 }, { "0.1": [9, 9] });
  assert.deepEqual(run.path, [[0, 0], [9, 9]]);
  const satin = movePoints({ type: "satin", center: [[0, 0], [5, 0]], width: 10, color: 0 }, { "0.0": [1, 2] });
  assert.deepEqual(satin.center[0], [1, 2]);
});

test("placement: maps an art point to where it is drawn in the design, and invert takes it back", () => {
  const f = art.objects.findIndex((o) => o.type === "fill");
  for (const o of [{ widthMm: 60 }, { widthMm: 90, turn: 90, mirror: true }, { widthMm: 78, edits: { [f]: { m: [0.8, 0.6, -0.6, 0.8, 120, -40] } } }]) {
    const M = placement(art, o, f), drawn = artObjects(art, o).find((x) => x.index === f);
    assert.ok(near(apply(M, linesOf(art.objects[f])[0][3]), drawn.shape[0][3]));
    assert.ok(near(apply(compose(invert(M), M), [3, 7]), [3, 7]));
  }
  assert.equal(invert([0, 0, 0, 0, 1, 1]), null);
  assert.deepEqual(invert(IDENTITY).map((v) => v + 0), IDENTITY);
});

test("artObjects: a moved point lands where it was dragged, and moves nothing else or the design's size", () => {
  const f = art.objects.findIndex((o) => o.type === "fill" && o.shape[0].length > 5);
  const o = { widthMm: 78, turn: 90 };
  const base = artObjects(art, o), M = placement(art, o, f);
  const target = [400, 300], key = "0.2";
  const moved = artObjects(art, { ...o, edits: { [f]: { points: { [key]: apply(invert(M), target) } } } });
  assert.ok(near(moved.find((x) => x.index === f).shape[0][2], target));
  assert.deepEqual(moved.find((x) => x.index === f).shape[0][1], base.find((x) => x.index === f).shape[0][1]);
  for (const x of base) if (x.index !== f) assert.deepEqual(moved.find((y) => y.index === x.index && y.type === x.type), x);
  // the point stays on the art when the design is resized: twice the width, twice as far from the corner
  const big = artObjects(art, { widthMm: 156, turn: 90, edits: { [f]: { points: { [key]: apply(invert(M), target) } } } });
  assert.ok(near(big.find((x) => x.index === f).shape[0][2], [800, 600]));
});
