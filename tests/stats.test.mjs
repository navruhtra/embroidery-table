import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read } from "../src/engine/formats/index.js";
import { Pattern } from "../src/engine/pattern.js";
import { analyze, quote, fitsHoop, DEFAULTS } from "../src/engine/stats.js";

const load = (f) => read(new Uint8Array(readFileSync(new URL(`../test-files/${f}`, import.meta.url))), f);

/** A 10 x 10 mm tatami-like block: rows 0.4 mm apart, 2.5 mm stitches. */
function block(layers = 1) {
  const p = new Pattern();
  p.addAbs(0, 0, 0);
  for (let l = 0; l < layers; l++)
    for (let row = 0; row <= 25; row++) {
      const y = row * 4;
      const xs = row % 2 ? [100, 75, 50, 25, 0] : [0, 25, 50, 75, 100];
      for (const x of xs) p.addAbs(0, x, y);
    }
  p.end();
  return p;
}

test("counts, size and run time follow the stated model", () => {
  const p = block();
  const s = analyze(p);
  assert.equal(s.counts.stitches, 1 + 26 * 5);
  assert.equal(s.widthMm, 10);
  assert.equal(s.heightMm, 10);
  assert.equal(s.runSeconds, Math.round((s.counts.stitches / DEFAULTS.spm) * 60));
});

test("thread length is the sewn path: 26 rows of 10 mm plus 25 steps of 0.4 mm", () => {
  const s = analyze(block());
  assert.ok(Math.abs(s.threadM - (26 * 10 + 25 * 0.4) / 1000) < 0.002, String(s.threadM));
});

test("one layer is not dense; eight layers stacked are", () => {
  assert.equal(analyze(block(1)).checks.filter((c) => c.id.startsWith("density")).length, 0);
  const dense = analyze(block(8));
  assert.ok(dense.checks.some((c) => c.id === "density-high"), JSON.stringify(dense.density));
});

test("long and short stitches are flagged", () => {
  const p = new Pattern();
  p.addAbs(0, 0, 0);
  p.addAbs(0, 150, 0); // 15 mm
  p.addAbs(0, 152, 0); // 0.2 mm
  p.end();
  const ids = analyze(p).checks.map((c) => c.id);
  assert.ok(ids.includes("long-stitches"));
  assert.ok(ids.includes("short-stitches"));
});

test("hoops: rotated fit counts; a 30 cm design fits none", () => {
  assert.ok(fitsHoop(170, 120, { w: 130, h: 180 }));
  const p = new Pattern();
  p.addAbs(0, 0, 0);
  p.addAbs(0, 100, 0);
  p.addAbs(0, 3000, 0);
  p.end();
  assert.ok(analyze(p).checks.some((c) => c.id === "hoop"));
});

test("quote: per thousand stitches with a minimum", () => {
  const s = analyze(load("Star.DST"));
  assert.equal(quote(s, { perThousand: 1, minimum: 5 }), 5);
  assert.equal(quote(s, { perThousand: 4, minimum: 5 }), Math.round((s.counts.stitches / 1000) * 4 * 100) / 100);
});

test("the sample designs read as sewable: no high-density flag", () => {
  for (const f of ["Star.DST", "Star.pes", "Star.JEF", "shamrockin.dst", "Embroidermodder.PES"]) {
    const s = analyze(load(f));
    assert.ok(!s.checks.some((c) => c.id === "density-high"), `${f}: ${JSON.stringify(s.density)}`);
    assert.ok(s.threadM > 1 && s.runSeconds > 60, f);
  }
});
