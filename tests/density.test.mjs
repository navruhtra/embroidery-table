// The density map (stats.js densityMap) the page's Density view draws.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read } from "../src/engine/formats/index.js";
import { Pattern } from "../src/engine/pattern.js";
import { analyze, densityMap, DEFAULTS } from "../src/engine/stats.js";

const load = (f) => read(new Uint8Array(readFileSync(new URL(`../test-files/${f}`, import.meta.url))), f);
/** A 10 x 10 mm tatami-like block: rows 0.4 mm apart, 2.5 mm stitches, `layers` times over. */
function block(layers = 1) {
  const p = new Pattern();
  p.addAbs(0, 0, 0);
  for (let l = 0; l < layers; l++)
    for (let row = 0; row <= 25; row++) {
      const xs = row % 2 ? [100, 75, 50, 25, 0] : [0, 25, 50, 75, 100];
      for (const x of xs) p.addAbs(0, x, row * 4);
    }
  p.end();
  return p;
}

test("densityMap: the layers per cell that analyze counts, with its thresholds", () => {
  for (const p of [block(1), block(8), load("Star.DST"), load("shamrockin.dst")]) {
    const s = analyze(p), m = densityMap(p);
    assert.equal(m.cell, DEFAULTS.densityCellMm * 10);
    assert.equal(m.warn, DEFAULTS.densityWarn);
    assert.equal(m.high, DEFAULTS.densityHigh);
    assert.equal(Math.round(Math.max(...m.cells.map((c) => c.layers)) * 10) / 10, s.density.maxLayers);
    const area = (lo, hi) => m.cells.filter((c) => c.layers >= lo && c.layers < hi).length * DEFAULTS.densityCellMm ** 2;
    assert.equal(area(m.high, Infinity), s.density.highMm2);
    assert.equal(area(m.warn, m.high), s.density.warnMm2);
  }
});

test("densityMap: one layer of rows 0.4 mm apart reads about one layer; eight read high", () => {
  const inner = (m) => m.cells.filter((c) => c.i > 0 && c.j > 0 && c.i < 4 && c.j < 4);
  assert.ok(inner(densityMap(block(1))).every((c) => c.layers > 0.8 && c.layers < 1.3));
  const m = densityMap(block(8));
  assert.ok(inner(m).every((c) => c.layers >= m.high));
  assert.deepEqual(densityMap(new Pattern()).cells, []);
});
