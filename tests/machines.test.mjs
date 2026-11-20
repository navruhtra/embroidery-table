// Machine profiles: every machine gets a file we write and it reads back; limits, hoops, speeds and trims as profiled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MACHINES, getMachine, formatFor, exportFor, machineReport, bestHoop, WRITABLE, jumpsForTrim } from "../src/engine/machines.js";
import { read } from "../src/engine/formats/index.js";
import { Pattern, STITCH, TRIM, COLOR_CHANGE } from "../src/engine/pattern.js";

const star = read(new Uint8Array(readFileSync(new URL("../test-files/Star.DST", import.meta.url))), "Star.DST");
const sewnCount = (p) => p.count(STITCH);

test("profiles are well formed: id, brand, class, a format we write, hoops with sizes", () => {
  const ids = new Set();
  for (const m of MACHINES) {
    assert.ok(m.id && !ids.has(m.id), `id ${m.id}`);
    ids.add(m.id);
    assert.ok(["home", "multi-needle", "commercial"].includes(m.class), m.id);
    assert.ok(WRITABLE.includes(formatFor(m)), `${m.id}: ${formatFor(m)}`);
    for (const h of m.hoops ?? []) assert.ok(h.name && (h.wMm == null || h.wMm > 0), `${m.id} hoop ${h.name}`);
  }
  assert.ok(MACHINES.length >= 49);
});

test("every machine's export reads back with every stitch", () => {
  for (const m of MACHINES) {
    const [file] = exportFor(star, m, "Star");
    const back = read(file.bytes, file.name);
    assert.ok(sewnCount(back) >= sewnCount(star), `${m.id}: ${sewnCount(back)} vs ${sewnCount(star)}`);
    assert.ok(/^[A-Za-z0-9_-]{1,8}\.[a-z0-9]{3}$/.test(file.name), file.name);
  }
});

test("DST trims are written as the machine's jump count (Melco 2, Tajima 3)", () => {
  const p = new Pattern();
  p.addAbs(STITCH, 0, 0); p.addAbs(STITCH, 50, 0); p.addAbs(TRIM, 50, 0); p.addAbs(STITCH, 400, 0); p.addAbs(STITCH, 450, 0); p.end();
  const jumpsBetween = (bytes) => { let n = 0; for (let i = 512; i + 2 < bytes.length; i += 3) if ((bytes[i + 2] & 0x83) === 0x83 && (bytes[i + 2] & 0xc3) !== 0xc3 && bytes[i + 2] !== 0xf3) n++; return n; };
  const melco = getMachine("melco-emt16x"), tajima = getMachine("tajima-tmar-kc");
  assert.equal(jumpsForTrim(melco), 2);
  assert.equal(jumpsForTrim(tajima), 3);
  // Same move (35 mm = 3 records) either way; the trim itself adds 2 or 3 jumps.
  assert.equal(jumpsBetween(exportFor(p, melco)[0].bytes) - jumpsBetween(exportFor(p, tajima)[0].bytes), -1);
});

test("Bernina gets EXP + INF (colours); the INF holds one record per colour block", () => {
  const files = exportFor(star, getMachine("bernina-7-series"), "Star");
  assert.deepEqual(files.map((f) => f.name), ["Star.exp", "Star.inf", "Star.bmp"]);
  const inf = files[1].bytes;
  const count = (inf[12] << 24) | (inf[13] << 16) | (inf[14] << 8) | inf[15];
  assert.equal(count, star.count(COLOR_CHANGE) + 1);
  assert.equal(files[2].bytes, null);
});

test("report: per-file limits, hoop by fit, cap speed, single-needle rethreads, no trimmer", () => {
  const pr = getMachine("brother-pr680w");
  const r = machineReport(star, pr);
  assert.equal(r.format, "PES");
  assert.ok(r.hoop && r.hoop.wMm * r.hoop.hMm <= 200 * 200, r.hoop?.name);
  assert.ok(!r.checks.some((c) => c.level === "high"), JSON.stringify(r.checks));
  // Over Brother's 500,000-stitch limit.
  const big = { ...pr, maxStitchesPerFile: 1000 };
  assert.ok(machineReport(star, big).checks.some((c) => c.id === "stitch-limit"));
  // Cap: slower, cap frame.
  const t = getMachine("tajima-tmar-kc");
  const flat = machineReport(star, t), cap = machineReport(star, t, { cap: true });
  assert.ok(cap.spm < flat.spm, `${cap.spm} vs ${flat.spm}`);
  assert.ok(cap.stats.runSeconds > flat.stats.runSeconds);
  assert.ok(cap.hoop?.cap);
  // Home single needle: colour change is a rethread.
  assert.ok(machineReport(star, getMachine("janome-mc550e")).checks.some((c) => c.id === "rethreads"));
  // Skitch has no trimmer.
  const p = new Pattern(); p.addAbs(STITCH, 0, 0); p.addAbs(STITCH, 50, 0); p.addAbs(TRIM, 50, 0); p.addAbs(STITCH, 100, 0); p.end();
  assert.ok(machineReport(p, getMachine("brother-skitch-pp1")).checks.some((c) => c.id === "no-trimmer"));
});

test("a design too large for every hoop is flagged; standard hoops are preferred to optional frames", () => {
  const pr = getMachine("brother-pr680w");
  assert.equal(bestHoop(pr, 500, 500), null);
  assert.ok(!/opt|cylinder/i.test(bestHoop(pr, 78, 58).name));
});

test("uploaded DST travel over 24.2 mm without a cut is flagged for machines that trim on jumps", () => {
  const p = new Pattern(); p.addAbs(STITCH, 0, 0); p.addAbs(STITCH, 50, 0); p.addAbs(1, 400, 0); p.addAbs(STITCH, 400, 0); p.addAbs(STITCH, 450, 0); p.end();
  assert.ok(machineReport(p, getMachine("tajima-tmar-kc")).checks.some((c) => c.id === "travel-trims"));
});
