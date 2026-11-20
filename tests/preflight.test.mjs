// Pre-flight (the Melco shop's checks), minimum-stitch enforcement, and the job sheet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { preflight, preflightFile } from "../src/engine/preflight.js";
import { enforceMinStitch } from "../src/engine/prepare.js";
import { jobSheet, needlePlan } from "../src/engine/jobsheet.js";
import { compile } from "../src/engine/compile.js";
import { svgToObjects } from "../src/engine/svg.js";
import { getMachine } from "../src/engine/machines.js";
import { read, write } from "../src/engine/formats/index.js";
import { Pattern, STITCH, JUMP, TRIM, COLOR_CHANGE } from "../src/engine/pattern.js";

const ids = (r) => r.faults.map((f) => f.id);
const logo = () => compile(svgToObjects(readFileSync(new URL("../test-files/art/logo-features.svg", import.meta.url), "utf8")).objects);
/** A clean piece: lock, 30 stitches of 2 mm, lock, trim. */
function clean(p, x0, y0) {
  const add = (x, y) => p.addAbs(STITCH, x0 + x, y0 + y);
  add(0, 0); add(6, 0); add(0, 0); add(6, 0); add(0, 0);
  for (let i = 1; i <= 30; i++) add(i * 20, 0);
  add(594, 0); add(600, 0); add(594, 0); add(600, 0);
  p.addAbs(TRIM, x0 + 600, y0);
}

test("a clean design is ready", () => {
  const p = new Pattern();
  clean(p, 0, 0);
  p.end();
  const r = preflight(p);
  assert.equal(r.verdict, "ready", JSON.stringify(r.faults));
});

test("each fault is found and located", () => {
  const p = new Pattern();
  clean(p, 0, 0);
  // Short stitches, a long one, no locks, many jumps after a trim, a tiny piece, ends without a trim.
  p.addAbs(JUMP, 100, 100); p.addAbs(JUMP, 130, 90); p.addAbs(JUMP, 100, 120); p.addAbs(JUMP, 140, 110);
  p.addAbs(STITCH, 140, 110); p.addAbs(STITCH, 142, 110); p.addAbs(STITCH, 300, 110); p.addAbs(STITCH, 330, 110);
  p.addAbs(TRIM, 330, 110);
  p.addAbs(JUMP, 400, 300); p.addAbs(STITCH, 400, 300); p.addAbs(STITCH, 405, 300); p.addAbs(TRIM, 405, 300);
  p.addAbs(JUMP, 500, 500); for (let i = 0; i < 20; i++) p.addAbs(STITCH, 500 + (i % 2) * 2, 500);
  p.end();
  const r = preflight(p);
  for (const id of ["short-stitches", "long-stitches", "jumps-after-trim", "no-locks", "tiny-pieces", "no-final-trim", "needle-holes"]) assert.ok(ids(r).includes(id), `${id} missing: ${ids(r)}`);
  assert.notEqual(r.verdict, "ready");
  const short = r.faults.find((f) => f.id === "short-stitches");
  assert.ok(short.at.length > 0 && short.at[0].length === 2);
});

test("a straight long move after a trim is only noted; DST's split records are not a fault", () => {
  const p = new Pattern();
  clean(p, 0, 0);
  p.addAbs(JUMP, 600, 500);
  clean(p, 600, 500);
  p.end();
  const r = preflightFile(write(p, "dst"), "x.dst");
  assert.ok(ids(r).includes("long-moves"));
  assert.ok(!ids(r).includes("jumps-after-trim"), JSON.stringify(r.faults));
});

test("caps: too tall is re-digitize; the 2.25 in limit", () => {
  const p = new Pattern();
  clean(p, 0, 0);
  clean(p, 0, 700);
  p.end();
  const r = preflight(p, { cap: true });
  assert.ok(ids(r).includes("cap-height"));
  assert.equal(r.verdict, "re-digitize");
});

test("a customer file: no colours in DST, safe scaling, machine hoop and limit", () => {
  const r = preflightFile(new Uint8Array(readFileSync(new URL("../test-files/Star.DST", import.meta.url))), "Star.DST", { machine: getMachine("brother-pr680w") });
  assert.ok(ids(r).includes("no-colours"));
  assert.deepEqual(r.facts.safeScale.widthMm, [53.2, 65]);
  assert.ok(r.facts.hoop);
});

test("enforceMinStitch leaves no stitch under the minimum and keeps run ends", () => {
  const p = new Pattern();
  for (const x of [0, 2, 3, 30, 31, 60, 61]) p.addAbs(STITCH, x, 0);
  p.end();
  const { pattern, dropped } = enforceMinStitch(p, 0.4);
  const st = pattern.stitches.filter((s) => s[2] === STITCH);
  for (let i = 1; i < st.length; i++) assert.ok(st[i][0] - st[i - 1][0] >= 4, JSON.stringify(st));
  assert.deepEqual(st[0].slice(0, 2), [0, 0]);
  assert.deepEqual(st[st.length - 1].slice(0, 2), [61, 0]);
  assert.ok(dropped >= 3);
});

test("our own logo, at the machine's minimum, passes a Melco pre-flight", () => {
  const p = enforceMinStitch(logo(), 0.4).pattern;
  const r = preflightFile(write(p, "dst"), "x.dst", { machine: getMachine("melco-emt16x") });
  assert.equal(r.verdict, "ready", JSON.stringify(r.faults));
});

test("needle plan: a colour keeps its needle; single needle is always 1", () => {
  const t = [0x1, 0x2, 0x1, 0x3].map((color) => ({ color }));
  assert.deepEqual(needlePlan(t, 6), [1, 2, 1, 3]);
  assert.deepEqual(needlePlan(t, 1), [1, 1, 1, 1]);
  assert.deepEqual(needlePlan(t, 2), [1, 2, 1, null]);
});

test("job sheet: self-contained HTML with the sequence, verdict, machine and assumptions", () => {
  const html = jobSheet(enforceMinStitch(logo(), 0.4).pattern, { name: "logo", machine: getMachine("ricoma-mt1501"), quantity: 24, notes: { Fabric: "Pique <polo>" } });
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!/<script/i.test(html));
  assert.ok(html.includes("<svg"));
  assert.equal((html.match(/<tr><td>\d+<\/td><td>/g) ?? []).length, 8); // 8 colour blocks
  assert.ok(html.includes("READY"));
  assert.ok(html.includes("Pique &lt;polo&gt;"));
  assert.ok(html.includes("assumed 33% of top thread"));
  assert.ok(html.includes("Machine settings to check"));
});
