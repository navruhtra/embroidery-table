// Path tools (src/paths.js): booleans, offset, simplify, specks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { combine, offsetShape, simplifyRing, simplifyLine, specks } from "../src/paths.js";
import { area, bounds, inside } from "../src/engine/geom.js";

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const total = (shape) => Math.abs(shape.reduce((t, r) => t + area(r), 0));
// even-odd area: outlines less holes, by sampling (rings may come in either winding)
const evenOdd = (shape, box) => { let n = 0; for (let x = box[0] + 0.5; x < box[2]; x++) for (let y = box[1] + 0.5; y < box[3]; y++) if (inside(shape, [x, y])) n++; return n; };

test("combine: unite, minus front, intersect of two overlapping squares", () => {
  const a = [sq(0, 0, 100)], b = [sq(50, 50, 100)];
  assert.equal(Math.round(total(combine("unite", a, b))), 17500);
  assert.equal(Math.round(total(combine("minus", a, b))), 7500);
  const both = combine("intersect", a, b);
  assert.equal(Math.round(total(both)), 2500);
  assert.deepEqual(bounds(both.flat()), [50, 50, 100, 100]);
  assert.deepEqual(combine("intersect", a, [sq(500, 500, 10)]), []);
  assert.throws(() => combine("nope", a, b));
});

test("combine: holes are kept, read even-odd", () => {
  const ring = [sq(0, 0, 100), sq(25, 25, 50)]; // a frame
  const cut = combine("minus", ring, [sq(0, 0, 50)]);
  assert.equal(evenOdd(cut, [0, 0, 100, 100]), 10000 - 2500 - 2500 + 625);
  const joined = combine("unite", ring, [sq(40, 40, 20)]); // a plug in the hole
  assert.equal(evenOdd(joined, [0, 0, 100, 100]), 10000 - 2500 + 400);
});

test("offsetShape: grows and shrinks a square; too far in, nothing is left", () => {
  const out = offsetShape([sq(0, 0, 100)], 10);
  assert.deepEqual(bounds(out.flat()).map(Math.round), [-10, -10, 110, 110]);
  const inn = offsetShape([sq(0, 0, 100)], -10);
  assert.deepEqual(bounds(inn.flat()).map(Math.round), [10, 10, 90, 90]);
  assert.deepEqual(offsetShape([sq(0, 0, 10)], -20), []);
});

test("simplify: points on a straight edge go, corners stay", () => {
  const busy = [[0, 0], [25, 0.5], [50, 0], [75, -0.5], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]];
  assert.deepEqual(simplifyRing(busy, 2).length, 4);
  assert.equal(simplifyRing([[0, 0], [1, 0], [2, 0], [3, 0]], 2), null);
  assert.deepEqual(simplifyLine([[0, 0], [5, 0.1], [10, 0]], 1), [[0, 0], [10, 0]]);
});

test("specks: objects under 1 mm both ways", () => {
  assert.deepEqual(specks([[1, [0, 0, 5, 9]], [2, [0, 0, 50, 5]], [3, [0, 0, 10, 10]], [4, null]]), [1]);
});

test("offsetShape: a star grows whole; a frame's hole closes up when grown past it", () => {
  const star = Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + (Math.PI * i) / 5, s = i % 2 ? 20 : 50; return [s * Math.cos(t), s * Math.sin(t)]; });
  const grown = offsetShape([star], 5);
  assert.equal(grown.length, 1); assert.ok(total(grown) > Math.abs(area(star)));
  const frame = [sq(0, 0, 100), sq(40, 40, 20)];
  assert.equal(offsetShape(frame, 5).length, 2);
  assert.equal(offsetShape(frame, 15).length, 1);
});
