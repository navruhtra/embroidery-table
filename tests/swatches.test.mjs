// Test swatches (src/swatches.js): stepped values, the grid, and swatches as named copies with their own settings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stepValues, gridOffsets, swatchName } from "../src/swatches.js";
import { readArt, artObjects, withCopies, compileArt, FIELDS } from "../src/art.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const art = readArt(svg);
const f = art.objects.find((o) => o.type === "fill").index;
const field = (kind, key) => FIELDS[kind].find((x) => x.key === key);

test("stepValues: evenly from one to the other, rounded to the step, in range, no repeats", () => {
  assert.deepEqual(stepValues(0.2, 0.6, 5, field("fill", "pullComp")), [0.2, 0.3, 0.4, 0.5, 0.6]);
  assert.deepEqual(stepValues(0.6, 0.2, 3, field("fill", "pullComp")), [0.6, 0.4, 0.2]);
  assert.deepEqual(stepValues(0, 1, 3, { step: 1 }), [0, 1]); // 0.5 rounds to 1, a repeat
  assert.deepEqual(stepValues(0.8, 2, 2, field("fill", "pullComp")), [0.8, 1]); // the field's maximum is 1 mm
  assert.equal(stepValues(1, 2, 99, { step: 0.01 }).length, 25);
  assert.equal(stepValues(1, 2, 1).length, 2);
  assert.deepEqual(stepValues(NaN, 2, 3), []);
  assert.deepEqual(stepValues(-45, 45, 3, field("fill", "angle")), [-45, 0, 45]);
});

test("gridOffsets: rows of about the square root, gap between", () => {
  assert.deepEqual(gridOffsets(10, 5, 5, 2), [[0, 0], [12, 0], [24, 0], [0, 7], [12, 7]]);
  assert.deepEqual(gridOffsets(10, 5, 1, 2), [[0, 0]]);
  assert.equal(new Set(gridOffsets(3, 3, 25, 1).map(String)).size, 25);
});

test("swatches as copies: each named, each sewn with its own value, in a grid", () => {
  const fl = field("fill", "spacing"), values = stepValues(0.3, 0.7, 3, fl), offs = gridOffsets(200, 200, 3, 30);
  const copies = values.map((v, k) => ({ id: 100 + k, of: f, name: swatchName(k, fl, v) }));
  const edits = Object.fromEntries(art.objects.map((o) => [o.index, { hidden: true }]));
  values.forEach((v, k) => { edits[100 + k] = { settings: { spacing: v }, m: [1, 0, 0, 1, offs[k][0], offs[k][1]] }; });
  const all = withCopies(art, copies);
  assert.deepEqual(all.slice(-3).map((o) => [o.name, o.copyName]), [["Swatch 1: Row spacing 0.3 mm", true], ["Swatch 2: Row spacing 0.5 mm", true], ["Swatch 3: Row spacing 0.7 mm", true]]);
  assert.equal(withCopies(art, [{ id: 100, of: f }]).at(-1).copyName, undefined);
  const objs = artObjects(art, { widthMm: 78, copies, edits, order: [...art.objects.map((o) => o.index), 100, 101, 102] });
  assert.deepEqual(objs.map((o) => o.index), [100, 101, 102]);
  assert.deepEqual(objs.map((o) => o.options.spacing), [3, 5, 7]);
  assert.deepEqual(objs[1].shape[0][0], [objs[0].shape[0][0][0] + 230, objs[0].shape[0][0][1]]);
  const p = compileArt({ svg, widthMm: 78, copies, edits, order: [100, 101, 102] });
  assert.equal(p.meta.objects.length, 3);
  assert.equal(swatchName(0, field("fill", "angle"), 45), "Swatch 1: Angle 45°");
  assert.equal(swatchName(1, { label: "Stagger, rows", unit: "" }, 3), "Swatch 2: Stagger, rows 3");
});
