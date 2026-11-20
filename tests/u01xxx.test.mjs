// Barudan U01 and Singer XXX (ported from pyembroidery 1.5.1). Reading Star.u01 and Star.xxx (written by
// pyembroidery) against its own reading, and writing every test file in both, run in formats.test.mjs; these are
// the formats' own rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read, write, detect } from "../src/engine/formats/index.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "../src/engine/pattern.js";
import { WRITABLE, MACHINES, formatFor } from "../src/engine/machines.js";

const design = () => {
  const p = new Pattern();
  p.addAbs(JUMP, 10, 10);
  for (const [x, y] of [[10, 10], [40, 10], [40, 60], [10, 60]]) p.addAbs(STITCH, x, y);
  p.addAbs(TRIM, 10, 60); p.addAbs(COLOR_CHANGE, 10, 60);
  p.addAbs(JUMP, 400, 300); // 49 mm away: split into several jumps
  for (const [x, y] of [[400, 300], [430, 330], [-200, 330]]) p.addAbs(STITCH, x, y); // a 63 mm stitch: split
  p.addAbs(STOP, -200, 330);
  p.addAbs(STITCH, -190, 340);
  p.addAbs(TRIM, -190, 340);
  p.end();
  p.threads = [{ color: 0x123456 }, { color: 0xabcdef }];
  return p;
};
const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH).map((s) => `${s[0]},${s[1]}`);
const steps = (p, cmd) => p.stitches.map((s, i) => (i && s[2] === cmd ? Math.max(Math.abs(s[0] - p.stitches[i - 1][0]), Math.abs(s[1] - p.stitches[i - 1][1])) : 0));

test("U01: header, needles for colour changes, stops, trims; steps split at 12.7 mm", () => {
  const bytes = write(design(), "u01"), back = read(bytes, "LOGO.U01");
  assert.ok(bytes.subarray(0, 0x80).every((b) => b === 0x30)); // 128 "0"
  assert.equal(bytes[0x100] & 0x1f, 0x09); // needle 1 first
  assert.deepEqual(bytes.slice(-3), new Uint8Array([0xf8, 0, 0]));
  assert.equal(back.count(COLOR_CHANGE), 1);
  assert.equal(back.count(STOP), 1);
  assert.equal(back.count(TRIM), 2);
  assert.ok(Math.max(...steps(back, STITCH), ...steps(back, JUMP)) <= 127);
  const a = sewn(design()), b = sewn(back); let k = 0; for (const q of b) if (q === a[k]) k++;
  assert.equal(k, a.length);
  assert.deepEqual(back.threads, []); // U01 holds no colours
  // Barudan numbers its files .U00 to .U99
  assert.equal(detect(new Uint8Array(8), "JOB.U03"), "u01");
});

test("XXX: threads kept; a stop is a colour change in the same thread; steps split at 12.3 mm; the colour count at 0x27", () => {
  const bytes = write(design(), "xxx"), back = read(bytes, "logo.xxx");
  assert.equal(bytes[0x27], 3);
  assert.deepEqual(back.threads.map((t) => t.color), [0x123456, 0xabcdef, 0xabcdef]);
  assert.equal(back.count(COLOR_CHANGE), 2);
  assert.equal(back.count(TRIM), 2);
  assert.ok(Math.max(...steps(back, STITCH), ...steps(back, JUMP)) <= 123);
  const a = sewn(design()), b = sewn(back); let k = 0; for (const q of b) if (q === a[k]) k++;
  assert.equal(k, a.length);
});

test("both are writable for machines; each machine still gets the file it got", () => {
  assert.ok(WRITABLE.includes("U01") && WRITABLE.includes("XXX"));
  const want = { "barudan-bekt-s1501cbiii": "DST", "singer-legacy-se300": "DST", "bernina-7-series": "EXP", "husqvarna-designer-epic": "VP3" };
  for (const [id, f] of Object.entries(want)) assert.equal(formatFor(MACHINES.find((m) => m.id === id)), f, id);
  // a machine that read only U01 or only XXX would now get it
  assert.equal(formatFor({ formats: ["U01", "DSB"] }), "U01");
  assert.equal(formatFor({ formats: ["XXX"] }), "XXX");
});

test("pyembroidery's Star.u01 and Star.xxx read as the same star as Star.DST", () => {
  const load = (f) => read(new Uint8Array(readFileSync(new URL(`../test-files/${f}`, import.meta.url))), f);
  const dst = sewn(load("Star.DST"));
  assert.deepEqual(sewn(load("Star.u01")), dst);
  assert.deepEqual(sewn(load("Star.xxx")), dst);
  assert.deepEqual(load("Star.xxx").threads.map((t) => t.color), [0x000000, 0xff2020]);
});
