// Machine formats: each reader against an independent reader (pyembroidery, recorded in tests/expected), and
// each writer by reading its output back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { read, write, FORMATS, detect } from "../src/engine/formats/index.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE, END } from "../src/engine/pattern.js";

const ref = JSON.parse(readFileSync(new URL("./expected/reference.json", import.meta.url))).files;
const load = (f) => read(new Uint8Array(readFileSync(new URL(`../test-files/${f}`, import.meta.url))), f);
const fingerprint = (stitches) =>
  createHash("sha256").update(stitches.map((s) => [Math.round(s[0]), Math.round(s[1]), s[2]].join(",")).join(";")).digest("hex");
const hex = (t) => "#" + t.color.toString(16).padStart(6, "0");
const sewn = (p) => p.stitches.filter((s) => s[2] === STITCH).map((s) => `${Math.round(s[0])},${Math.round(s[1])}`);

for (const [file, want] of Object.entries(ref)) {
  test(`read ${file}: every command and thread as pyembroidery reads it`, () => {
    const p = load(file);
    assert.equal(p.stitches.length, want.commands);
    assert.equal(p.count(STITCH), want.stitches);
    assert.equal(p.count(COLOR_CHANGE), want.colourChanges);
    assert.equal(fingerprint(p.stitches), want.sha256);
    assert.deepEqual(p.threads.map(hex), want.threads);
  });

  for (const format of Object.keys(FORMATS)) {
    test(`write ${file} as ${format}: read back, every stitch in order, colours kept`, () => {
      const src = load(file);
      const back = read(write(src, format), `x.${format}`);
      const a = sewn(src), b = sewn(back);
      // Long stitches may be split to fit the format; every original point is still sewn, in order.
      let j = 0;
      for (const pt of b) if (pt === a[j]) j++;
      assert.equal(j, a.length, `${a.length - j} stitch points missing`);
      assert.equal(back.count(COLOR_CHANGE) + back.count(STOP), src.count(COLOR_CHANGE) + src.count(STOP));
      if (format === "vp3") assert.deepEqual(back.threads.map(hex), src.threadsForBlocks().map(hex));
    });
  }
}

test("detect by content and by extension", () => {
  assert.equal(detect(new TextEncoder().encode("#PES0001...."), "a.bin"), "pes");
  assert.equal(detect(new TextEncoder().encode("%vsm%\0"), "a.bin"), "vp3");
  assert.equal(detect(new TextEncoder().encode("LA:Star   "), "a.bin"), "dst");
  assert.equal(detect(new Uint8Array([1, 2, 3]), "a.JEF"), "jef");
  assert.equal(detect(new Uint8Array([1, 2, 3]), "a.txt"), null);
});

test("DST: every step from -121 to 121 on both axes survives a write and read", () => {
  const p = new Pattern();
  for (let d = -121; d <= 121; d++) p.stitch(d, -d);
  p.end();
  const back = read(write(p, "dst"), "x.dst");
  assert.deepEqual(sewn(back), sewn(p));
});

test("long stitches are split to the format's limit; jumps too", () => {
  const p = new Pattern();
  p.stitch(0, 0);
  p.stitch(300, 0); // 30 mm
  p.move(0, 500); // 50 mm jump
  p.stitch(10, 10);
  p.end();
  for (const [format, limit] of [["dst", 121], ["exp", 127], ["jef", 127]]) {
    const back = read(write(p, format), `x.${format}`);
    let x = 0, y = 0;
    for (const [sx, sy, cmd] of back.stitches) {
      if (cmd === STITCH || cmd === JUMP) assert.ok(Math.abs(sx - x) <= limit && Math.abs(sy - y) <= limit, `${format} step too long`);
      x = sx;
      y = sy;
    }
    const last = back.stitches.filter((s) => s[2] === STITCH).pop();
    assert.deepEqual([last[0], last[1]], [310, 510], format);
  }
});

test("a trim survives DST (as a jump run), EXP, PES and VP3", () => {
  const p = new Pattern();
  p.stitch(0, 0);
  p.stitch(20, 0);
  p.trim();
  p.move(200, 0);
  p.stitch(10, 0);
  p.stitch(10, 0);
  p.end();
  for (const format of ["dst", "exp", "pes", "vp3"]) {
    const back = read(write(p, format), `x.${format}`);
    assert.ok(back.count(TRIM) >= 1, `${format}: no trim`);
  }
});

test("thread colours: PES and JEF pick the nearest palette thread; VP3 keeps exact RGB", () => {
  const p = new Pattern();
  p.threads = [{ color: 0xed171f }, { color: 0x000000 }];
  p.stitch(0, 0);
  p.stitch(20, 20);
  p.colorChange();
  p.stitch(20, 0);
  p.end();
  assert.deepEqual(read(write(p, "pes"), "x.pes").threads.map(hex), ["#ed171f", "#000000"]);
  assert.deepEqual(read(write(p, "jef"), "x.jef").threads.map(hex).length, 2);
  assert.deepEqual(read(write(p, "vp3"), "x.vp3").threads.map(hex), ["#ed171f", "#000000"]);
});

test("an empty design writes and reads in every format", () => {
  const p = new Pattern();
  p.end();
  for (const format of Object.keys(FORMATS)) {
    const back = read(write(p, format), `x.${format}`);
    assert.equal(back.count(STITCH), 0, format);
    assert.equal(back.stitches[back.stitches.length - 1][2], END, format);
  }
});
