// Projects (src/project.js): save and open the whole design; the autosave's storage; the offline files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { projectOf, readProject, projectFileName, autosaveGet, autosaveSet, autosaveClear, PROJECT_KIND } from "../src/project.js";
import { readArt, compileArt } from "../src/art.js";
import { read } from "../src/engine/formats/index.js";
import { addFinalTrim } from "../src/engine/fixes.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const art = readArt(svg);
const state = {
  file: { name: "logo.svg", kind: "art", svg }, widthMm: 64, spacing: 4.5, fabricType: "fleece", turn: 90, mirror: true,
  edits: { 2: { color: 0x00ff00, kind: "contour" }, 100: { m: [1, 0, 0, 1, 30, 40] }, 101: { hidden: true } },
  order: [...art.objects.map((o) => o.index).reverse(), 100, 101], copies: [{ id: 100, of: 2 }],
  added: [{ id: 101, type: "fill", shape: [[[0, 0], [50, 0], [50, 50]]], color: 255, name: "Triangle" }],
  bridge: 2, overlaps: true, machine: "tajima-tmez-sc1501", cap: false, fabric: "#1f2a44",
};

test("a project saved and opened again stitches exactly as the design did", () => {
  const pj = projectOf(state, { baseName: "LOGO", notes: "left chest" });
  assert.equal(pj.kind, PROJECT_KIND);
  const back = readProject(JSON.stringify(pj));
  assert.equal(back.svg, svg);
  assert.equal(back.machine, "tajima-tmez-sc1501");
  assert.equal(back.fabric, "#1f2a44");
  assert.equal(back.baseName, "LOGO");
  assert.equal(back.notes, "left chest");
  const job = (s) => ({ svg, widthMm: s.widthMm, spacing: s.spacing, fabric: s.fabricType, turn: s.turn, mirror: s.mirror, edits: s.edits, order: s.order, copies: s.copies, added: s.added, bridge: s.bridge, removeOverlaps: s.overlaps });
  assert.deepEqual(compileArt(job(back.design)).stitches, compileArt(job(state)).stitches);
});

test("a stitch file's project keeps its stitches as they are now (after fixes)", () => {
  const p = addFinalTrim(read(new Uint8Array(readFileSync(new URL("../test-files/Star.DST", import.meta.url))), "Star.DST")).pattern;
  const back = readProject(JSON.stringify(projectOf({ file: { name: "Star.DST", kind: "stitch", format: "dst" }, pattern: p, machine: "x" })));
  assert.deepEqual(back.stitch.stitches, p.stitches);
  assert.equal(back.stitch.format, "dst");
});

test("files that are not projects are refused with a plain reason; bad fields are dropped", () => {
  assert.throws(() => readProject("<svg/>"), /not JSON/);
  assert.throws(() => readProject("{}"), /not an Embroidery Table project/);
  assert.throws(() => readProject(JSON.stringify({ kind: PROJECT_KIND, version: 9, svg })), /newer/);
  assert.throws(() => readProject(JSON.stringify({ kind: PROJECT_KIND, version: 1, stitch: { stitches: [] } })), /no design/);
  assert.throws(() => projectOf({}), /load a design/);
  const d = readProject(JSON.stringify({ kind: PROJECT_KIND, version: 1, svg, design: { turn: 45, order: [1, "x", 2.5, 3], copies: [{ id: 1 }, { id: 9, of: 2 }], edits: [] } })).design;
  assert.equal(d.turn, 0);
  assert.deepEqual(d.order, [1, 3]);
  assert.deepEqual(d.copies, [{ id: 9, of: 2 }]);
  assert.deepEqual(d.edits, {});
});

test("project file names", () => {
  assert.equal(projectFileName("logo.svg"), "logo.embtable.json");
  assert.equal(projectFileName("My Cap Logo (v2).dst"), "My-Cap-Logo-v2-.embtable.json");
  assert.equal(projectFileName(""), "design.embtable.json");
});

test("autosave without IndexedDB (here, Node) gives null and false, never a throw", async () => {
  assert.equal(await autosaveGet(), null);
  assert.equal(await autosaveSet({ a: 1 }), false);
  assert.equal(await autosaveClear(), false);
});

test("offline: the manifest is scoped to the page's folder and the worker is next to the page", () => {
  const m = JSON.parse(readFileSync(new URL("../src/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(m.scope, "./");
  assert.equal(m.start_url, "./index.html");
  assert.ok(readFileSync(new URL("../src/index.html", import.meta.url), "utf8").includes('rel="manifest" href="manifest.webmanifest"'));
  for (const f of ["sw.js", "manifest.webmanifest", "project.js"]) assert.ok(readFileSync(new URL(`../src/${f}`, import.meta.url)).length > 0, f);
});
