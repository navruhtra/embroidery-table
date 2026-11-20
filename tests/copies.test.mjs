// Copies in src/art.js: duplicate and paste, each copy with its own edits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, artObjects, withCopies, compileArt } from "../src/art.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const art = readArt(svg);
const f = art.objects.findIndex((o) => o.type === "fill");

test("withCopies: copies follow the art under their own numbers; bad ones are left out", () => {
  const all = withCopies(art, [{ id: 100, of: f }, { id: 101, of: 100 }, { id: 3, of: f }, { id: 102, of: 999 }, { id: 1.5, of: f }]);
  assert.equal(all.length, art.objects.length + 2);
  assert.deepEqual(all.slice(-2).map((o) => [o.index, o.copyOf]), [[100, f], [101, f]]);
  assert.deepEqual(all[all.length - 1].shape, art.objects[f].shape);
  assert.equal(withCopies(art, undefined), art.objects);
});

test("artObjects: a copy is sewn where its order says, with its own move; the size of the design is unchanged", () => {
  const o = { widthMm: 78 };
  const base = artObjects(art, o);
  const order = [...art.objects.map((x) => x.index)];
  order.splice(order.indexOf(f) + 1, 0, 100);
  const withCopy = artObjects(art, { ...o, copies: [{ id: 100, of: f }], order, edits: { 100: { m: [1, 0, 0, 1, 20, 30], color: 0xff0000 } } });
  assert.equal(withCopy.length, base.length + 1);
  assert.equal(withCopy[withCopy.findIndex((x) => x.index === f) + 1].index, 100);
  const src = withCopy.find((x) => x.index === f), copy = withCopy.find((x) => x.index === 100);
  assert.deepEqual(copy.shape[0][0], [src.shape[0][0][0] + 20, src.shape[0][0][1] + 30]);
  assert.equal(copy.color, 0xff0000);
  // the original and the rest are as they were
  for (const x of base) assert.deepEqual(withCopy.find((y) => y.index === x.index && y.type === x.type), x);
  // hidden like any object, and compiled through the worker's call
  assert.equal(artObjects(art, { ...o, copies: [{ id: 100, of: f }], edits: { 100: { hidden: true } } }).length, base.length);
  const n = compileArt({ svg, widthMm: 78 }).stitches.length, n2 = compileArt({ svg, widthMm: 78, copies: [{ id: 100, of: f }], edits: { 100: { m: [1, 0, 0, 1, 50, 0] } } }).stitches.length;
  assert.ok(n2 > n);
});
