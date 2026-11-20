// Smart guides (src/guides.js): snapping a moved or resized box to other boxes and the design's centre.
import { test } from "node:test";
import assert from "node:assert/strict";
import { guideTargets, nearestGuide, snapMove, snapScale } from "../src/guides.js";

const other = [100, 100, 200, 160];
const targets = guideTargets([other], [0, 0]);

test("guideTargets: three x and three y per box, and the centre", () => {
  assert.deepEqual(targets.xs.map((t) => t.v), [100, 150, 200, 0]);
  assert.deepEqual(targets.ys.map((t) => t.v), [100, 130, 160, 0]);
  assert.equal(nearestGuide([96, 300], targets.xs, 5).at, 100);
  assert.equal(nearestGuide([90], targets.xs, 5), null);
});

test("snapMove: the left edge lands on the other's right edge, with a guide across both", () => {
  const box = [300, 400, 340, 440];
  const r = snapMove(box, -97, -4, targets, 6);
  assert.equal(r.dx, -100); // left edge 203 -> 200
  assert.equal(r.dy, -4); // nothing near in y
  assert.deepEqual(r.guides, [{ x: 200, from: 100, to: 436 }]);
});

test("snapMove: centres snap to centres, and the design centre crosses the view", () => {
  const r = snapMove([0, 0, 40, 40], 128, 108, targets, 6); // centre 148,128 -> 150,130
  assert.equal(r.dx, 130); assert.equal(r.dy, 110);
  const c = snapMove([10, 10, 50, 50], -10, 0, targets, 6, { y: true }); // edges 0 and 40, centre 20: the left edge is on 0
  assert.equal(c.dx, -10);
  const z = snapMove([10, 10, 50, 50], -28, 0, targets, 6, { y: true }); // centre 2 -> the design centre, 0
  assert.equal(z.dx, -30); assert.equal(z.dy, 0);
  assert.equal(z.guides[0].from, -Infinity);
});

test("snapMove: a locked axis does not move", () => {
  const r = snapMove([300, 98, 340, 120], -97, 0, targets, 6, { y: true });
  assert.equal(r.dy, 0);
});

test("snapScale: the dragged side lands on a target; a corner keeps proportions", () => {
  const box = [300, 300, 400, 400], anchor = [300, 300];
  // the east side dragged to x 197 (anchored at x 0) snaps to the other's right edge, 200
  const s = snapScale(box, [0, 300], 197 / 400, 1, { x: 400, y: null }, targets, 6);
  assert.equal(s.sx, 0.5);
  // a south-east corner kept in proportion: the right edge snaps, the height follows it
  const k = snapScale([0, 0, 100, 100], [0, 0], 1.98, 1.98, { x: 100, y: 100 }, targets, 6, true);
  assert.equal(k.sx, 2); assert.equal(k.sy, 2); // right edge 198 -> 200, height follows
  assert.equal(k.guides.length, 1);
  const free = snapScale(box, anchor, 1, 1, { x: null, y: null }, targets, 6);
  assert.deepEqual([free.sx, free.sy, free.guides.length], [1, 1, 0]);
});
