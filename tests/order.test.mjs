// Sewing order on the canvas (src/order.js): object numbers where each starts, colour blocks, first and last stitch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderLabels, blockLabels, designEnds } from "../src/order.js";
import { compileArt, readArt } from "../src/art.js";
import { Pattern, STITCH, JUMP, COLOR_CHANGE } from "../src/engine/pattern.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");

test("orderLabels: one number per object, as in Layers, where it starts", () => {
  const sewn = [{ index: 4, first: [1, 1] }, { index: 4, first: [9, 9] }, { index: 2, first: [5, 5] }, { index: null, first: [0, 0] }];
  assert.deepEqual(orderLabels(sewn, [0, 2, 4]), [{ index: 4, n: 3, at: [1, 1] }, { index: 2, n: 2, at: [5, 5] }]);
  assert.deepEqual(orderLabels(undefined, []), []);
  // the sample: every sewn object once, in sewing order, the numbers rising
  const order = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], p = compileArt({ svg, widthMm: 78, order, edits: { 3: { hidden: true } } });
  const labels = orderLabels(p.meta.objects, order);
  assert.deepEqual(labels.map((l) => l.index), order.filter((i) => i !== 3));
  assert.deepEqual(labels.map((l) => l.n), [1, 2, 3, 4, 5, 6, 8, 9, 10]); // the hidden 7th keeps its number in Layers
  assert.equal(readArt(svg).objects.length - 1, labels.length);
});

test("blockLabels and designEnds: colour blocks numbered where they start; the first and last needle points", () => {
  const p = new Pattern();
  p.addAbs(JUMP, 5, 5); p.addAbs(STITCH, 10, 0); p.addAbs(STITCH, 20, 0); p.addAbs(COLOR_CHANGE, 20, 0);
  p.addAbs(JUMP, 40, 0); p.addAbs(STITCH, 40, 0); p.addAbs(STITCH, 50, 5);
  assert.deepEqual(blockLabels(p.stitches), [{ index: 0, n: 1, at: [10, 0] }, { index: 1, n: 2, at: [40, 0] }]);
  assert.deepEqual(designEnds(p.stitches), { first: [10, 0], last: [50, 5] });
  assert.equal(designEnds([]), null);
});
