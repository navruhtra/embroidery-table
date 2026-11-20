// Drawn shapes: the outlines (src/shapes.js) and how art.js sews them (withAdded).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dragBox, snapAngle, rectangle, ellipse, polygon, star, shapePoints } from "../src/shapes.js";
import { readArt, artObjects, withAdded, withCopies, artMatrix, invert, apply, compileArt } from "../src/art.js";
import { bounds } from "../src/engine/geom.js";

const close = (a, b, e = 1e-6) => a.every((v, i) => Math.abs(v - b[i]) < e);

test("dragBox: corner to corner, Shift square, Alt from the centre", () => {
  assert.deepEqual(dragBox([10, 10], [0, 30]), [0, 10, 10, 30]);
  assert.deepEqual(dragBox([10, 10], [20, 40], { square: true }), [10, 10, 40, 40]);
  assert.deepEqual(dragBox([10, 10], [15, 20], { centre: true }), [5, 0, 15, 20]);
  assert.deepEqual(dragBox([0, 0], [-10, 4], { square: true, centre: true }), [-10, -10, 10, 10]);
  assert.ok(close(snapAngle([0, 0], [10, 1]), [Math.hypot(10, 1) * Math.cos(Math.atan2(1, 10)), 0]));
});

test("rectangle, ellipse, polygon and star fill the box dragged", () => {
  const box = [0, 0, 200, 100];
  assert.deepEqual(rectangle(box), [[0, 0], [200, 0], [200, 100], [0, 100]]);
  const round = rectangle(box, 30);
  assert.ok(close(bounds(round), box)); assert.equal(round.length, 36);
  assert.ok(close(bounds(rectangle(box, 999)), box)); // the radius is at most half the short side
  const el = ellipse(box);
  assert.ok(close(bounds(el), box, 0.5)); assert.ok(el.length >= 24);
  const hex6 = polygon(box, 6);
  assert.equal(hex6.length, 6); assert.ok(close(hex6[0], [100, 0]));
  const st = star([0, 0, 100, 100], 5, 0.5);
  assert.equal(st.length, 10); assert.ok(close(st[0], [50, 0])); assert.ok(Math.abs(Math.hypot(st[1][0] - 50, st[1][1] - 50) - 25) < 1e-9);
  assert.equal(shapePoints("line", [0, 0], [5, 5]).length, 2);
  assert.equal(shapePoints("polygon", [0, 0], [50, 50], { sides: 8 }).length, 8);
  assert.equal(polygon(box, 1).length, 3);
});

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const art = readArt(svg);

test("withAdded: drawn shapes join the art; broken ones are left out", () => {
  const added = [{ id: 50, type: "fill", shape: [[[0, 0], [10, 0], [10, 10]]], color: 255, name: "Rectangle" }, { id: 51, type: "run", path: [[0, 0], [5, 5]] },
    { id: 52, type: "fill", shape: [[[0, 0], [1, 1]]] }, { id: 0, type: "run", path: [[0, 0], [1, 1]] }, { id: 53, type: "run", path: [[0, NaN], [1, 1]] }];
  const all = withAdded(art, added);
  assert.deepEqual(all.slice(art.objects.length).map((o) => [o.index, o.type, o.drawn]), [[50, "fill", true], [51, "run", true]]);
  // a copy of a drawn shape
  assert.equal(withCopies({ objects: all }, [{ id: 60, of: 50 }]).at(-1).shape, all.find((o) => o.index === 50).shape);
});

test("a shape drawn in the design lands where it was drawn, is sewn, and does not resize the design", () => {
  const o = { widthMm: 78 }, M = artMatrix(art, o), inv = invert(M);
  const drawn = rectangle([100, 100, 300, 250], 20);
  const added = [{ id: 50, type: "fill", shape: [drawn.map((q) => apply(inv, q))], color: 0x00ff00, name: "Rectangle" }];
  const objs = artObjects(art, { ...o, added });
  const sq = objs.find((x) => x.index === 50);
  assert.ok(close(bounds(sq.shape[0]), [100, 100, 300, 250], 1e-6));
  assert.equal(sq.color, 0x00ff00);
  const base = artObjects(art, o);
  for (const x of base) assert.deepEqual(objs.find((y) => y.index === x.index && y.type === x.type), x);
  // turned with the art: a quarter turn moves it
  const turned = artObjects(art, { ...o, turn: 90, added }).find((x) => x.index === 50);
  assert.notDeepEqual(bounds(turned.shape[0]), bounds(sq.shape[0]));
  const n = compileArt({ svg, widthMm: 78 }).stitches.length, n2 = compileArt({ svg, widthMm: 78, added }).stitches.length;
  assert.ok(n2 > n + 100);
});

import { penPath } from "../src/shapes.js";
test("penPath: corners are straight, dragged points curve, a closed path does not repeat its start", () => {
  const corners = [{ p: [0, 0] }, { p: [100, 0] }, { p: [100, 100] }];
  assert.deepEqual(penPath(corners), [[0, 0], [100, 0], [100, 100]]);
  assert.deepEqual(penPath(corners, true), [[0, 0], [100, 0], [100, 100]]);
  assert.equal(penPath([{ p: [0, 0] }, { p: [100, 0] }], true).length, 2);
  // a smooth point at the top of an arch: the curve passes through it and bulges
  const arch = penPath([{ p: [0, 100] }, { p: [100, 0], in: [50, 0], out: [150, 0] }, { p: [200, 100] }]);
  assert.ok(arch.some((q) => q[0] === 100 && q[1] === 0));
  assert.ok(arch.length > 8);
  const mid = arch[Math.floor(arch.length / 4)];
  assert.ok(mid[1] < 100 - mid[0], "the curve bulges outside the straight line");
  assert.deepEqual(penPath([]), []);
});
