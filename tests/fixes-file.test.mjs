// Stitch-file fixes (src/engine/fixes.js), on the real files in test-files/ and on small made-up designs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read, write } from "../src/engine/formats/index.js";
import { preflight } from "../src/engine/preflight.js";
import { Pattern, STITCH, JUMP, TRIM, END, COLOR_CHANGE } from "../src/engine/pattern.js";
import { mergeShort, addFinalTrim, addLocks, deleteBlock, moveBlock, recolourBlock, rotate90, mirror } from "../src/engine/fixes.js";

const file = (f) => read(new Uint8Array(readFileSync(new URL(`../test-files/${f}`, import.meta.url))), f);
const ids = (p) => preflight(p).faults.map((x) => x.id);
const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH).map((s) => `${s[0]},${s[1]}`);

test("merge short stitches: the pre-flight's short-stitch fault goes; the input is not changed", () => {
  const p = file("Star.DST"), before = JSON.stringify(p.stitches);
  assert.ok(ids(p).includes("short-stitches"));
  const r = mergeShort(p, 0.4);
  assert.ok(r.count > 0);
  assert.ok(!ids(r.pattern).includes("short-stitches"));
  assert.equal(JSON.stringify(p.stitches), before);
  assert.equal(r.pattern.stitches[r.pattern.stitches.length - 1][2], END);
});

test("add the final trim: once, after the last stitch; a design ending on one is left", () => {
  const p = file("shamrockin.dst");
  assert.ok(ids(p).includes("no-final-trim"));
  const r = addFinalTrim(p);
  assert.equal(r.count, 1);
  assert.ok(!ids(r.pattern).includes("no-final-trim"));
  assert.equal(r.pattern.count(TRIM), p.count(TRIM) + 1);
  assert.equal(addFinalTrim(r.pattern).count, 0);
  // and it survives writing: DST writes the trim as its jump run
  assert.ok(!ids(read(write(r.pattern, "dst"), "x.dst")).includes("no-final-trim"));
});

test("add missing locks: the no-locks fault goes, and every original needle point is still sewn, in order", () => {
  const p = file("Embroidermodder.EXP");
  assert.ok(ids(p).includes("no-locks"));
  const r = addLocks(p);
  assert.ok(r.count > 0);
  assert.ok(!ids(r.pattern).includes("no-locks"));
  const a = sewn(p), b = sewn(r.pattern);
  let k = 0;
  for (const q of b) if (q === a[k]) k++;
  assert.equal(k, a.length);
  // a piece that has its locks gets none
  assert.equal(addLocks(r.pattern).count, 0);
});

const twoBlocks = () => {
  const p = new Pattern();
  for (const [x, c] of [[0, STITCH], [30, STITCH], [60, STITCH], [90, STITCH]]) p.addAbs(c, x, 0);
  p.addAbs(TRIM, 90, 0); p.addAbs(COLOR_CHANGE, 90, 0);
  p.addAbs(JUMP, 0, 100);
  for (const x of [0, 30, 60, 90]) p.addAbs(STITCH, x, 100);
  p.addAbs(TRIM, 90, 100); p.end();
  p.threads = [{ color: 0xff0000 }, { color: 0x0000ff }];
  return p;
};

test("delete a colour block: its stitches and thread go, the rest are sewn as they were", () => {
  const s = file("Star.DST"), blocks = s.colorBlocks();
  const d = deleteBlock(s, 0);
  assert.equal(d.colorBlocks().length, blocks.length - 1);
  assert.deepEqual(sewn(d), blocks[1].filter((x) => x[2] === STITCH).map((x) => `${x[0]},${x[1]}`));
  assert.equal(deleteBlock(d, 0), null); // the only block left
  const p = deleteBlock(twoBlocks(), 1);
  assert.deepEqual(p.threads.map((t) => t.color), [0xff0000]);
  assert.ok(!ids(p).includes("no-final-trim"));
});

test("move a colour block: blocks and threads swap; it can't go past either end; the end trim is kept", () => {
  const p = twoBlocks(), m = moveBlock(p, 1, -1);
  assert.deepEqual(m.threads.map((t) => t.color), [0x0000ff, 0xff0000]);
  const [b0, b1] = m.colorBlocks().map((b) => b.filter((x) => x[2] === STITCH).map((x) => x[1]));
  assert.ok(b0.every((y) => y === 100) && b1.every((y) => y === 0));
  assert.equal(moveBlock(p, 0, -1), null);
  assert.equal(moveBlock(p, 1, 1), null);
  assert.ok(!ids(m).includes("no-final-trim"));
  // the jump to the moved block's start is kept: no stitch longer than the design's own
  assert.ok(!ids(m).includes("long-stitches"));
  // and back again gives the same blocks
  assert.deepEqual(sewn(moveBlock(m, 0, 1)), sewn(p));
});

test("recolour a block: only its thread changes", () => {
  const r = recolourBlock(twoBlocks(), 1, 0x00ff00);
  assert.deepEqual(r.threads.map((t) => t.color), [0xff0000, 0x00ff00]);
  assert.deepEqual(r.stitches, twoBlocks().stitches);
});

test("rotate 90° and mirror: sizes swap, four turns or two mirrors give the design back, every format still writes", () => {
  const p = file("Star.DST"), [a, b, c, d] = p.sewnBounds();
  const r = rotate90(p), [e, f, g, h] = r.sewnBounds();
  assert.equal(g - e, d - b);
  assert.equal(h - f, c - a);
  // each turn is about the middle rounded to 0.1 mm, so the design can sit 0.1 mm off: compared from its corner
  const shape = (q) => { const [x0, y0] = q.sewnBounds(); return q.stitches.map((s) => [s[0] - x0, s[1] - y0, s[2]]); };
  assert.deepEqual(shape(rotate90(rotate90(rotate90(r)))), shape(p));
  assert.deepEqual(shape(rotate90(r, -1)), shape(p));
  assert.deepEqual(shape(mirror(mirror(p))), shape(p));
  const m = mirror(p), [ma, , mc] = m.sewnBounds();
  assert.equal(mc - ma, c - a);
  assert.equal(m.stitches[5][0] - ma, c - p.stitches[5][0]); // left becomes right
  for (const f of ["dst", "pes", "exp", "jef", "vp3"]) assert.equal(read(write(r, f), `x.${f}`).count(STITCH) >= r.count(STITCH), true, f);
});
