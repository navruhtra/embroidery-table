// Stitch styles: contour fill, E-stitch, manual; and every style reachable from the art's objects.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile } from "../src/engine/compile.js";
import { analyze } from "../src/engine/stats.js";
import { eStitch, manualStitch } from "../src/engine/stitches/contour.js";
import { contourChains, insetShape } from "../src/engine/stitches/isolines.js";
import { inside } from "../src/engine/geom.js";
import { readArt, artObjects, kindsFor, FIELDS, EDIT_DEFAULTS, compileArt } from "../src/art.js";

const sq = [[0, 0], [300, 0], [300, 200], [0, 200]], hole = [[100, 60], [200, 60], [200, 140], [100, 140]];
const circle = [...Array(48)].map((_, i) => [100 + 100 * Math.cos((i / 48) * 2 * Math.PI), 100 + 100 * Math.sin((i / 48) * 2 * Math.PI)]);

test("contour: rings 0.4 mm apart fill the shape; one run, no cut inside", () => {
  const chains = contourChains([circle], { spacing: 4, maxRings: 400 });
  assert.equal(chains.length, 1, "a disc is one chain (one spiral)");
  assert.ok(chains[0].length >= 22 && chains[0].length <= 26, `${chains[0].length} rings in a 10 mm radius`);
  for (const sh of [[circle], [sq], [sq, hole]]) {
    const s = analyze(compile([{ type: "contour", shape: sh, color: 0 }]));
    assert.ok(s.counts.trims <= (sh.length > 1 ? 5 : 1), `${s.counts.trims} cuts`);
    assert.ok(s.widthMm <= (sh[0] === circle ? 20 : 30));
  }
  // with a hole, no stitch lands inside the hole
  const p = compile([{ type: "contour", shape: [sq, hole], color: 0 }]);
  const inHole = p.stitches.filter((q) => q[2] === 0 && inside([[[105, 65], [195, 65], [195, 135], [105, 135]]], q)).length;
  assert.equal(inHole, 0);
});

test("E-stitch: prongs go into a shape, whichever way round it runs", () => {
  for (const ring of [[...sq, sq[0]], [...sq, sq[0]].reverse()]) {
    const r = eStitch(ring, { width: 20, spacing: 25 }, [sq]);
    assert.ok(r.every((q) => q[0] >= -0.01 && q[0] <= 300.01 && q[1] >= -0.01 && q[1] <= 200.01));
  }
  const open = eStitch([[0, 0], [300, 0]], { width: 20, spacing: 25, side: -1 });
  assert.ok(open.some((q) => Math.abs(q[1]) > 19));
});

test("manual: points kept as drawn, repeats dropped", () => {
  assert.deepEqual(manualStitch([[0, 0], [10, 0], [10, 0.01], [20, 5]]), [[0, 0], [10, 0], [20, 5]]);
});

test("every style of every sample object compiles, and defaults leave the design as it was", () => {
  const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8"), art = readArt(svg);
  const base = analyze(compileArt({ svg, widthMm: 78, spacing: 4 })).counts.stitches;
  assert.equal(base, analyze(compileArt({ svg, widthMm: 78, spacing: 4, edits: { 2: { settings: { ...EDIT_DEFAULTS.fill, spacing: undefined } } } })).counts.stitches);
  for (const o of art.objects) for (const kind of kindsFor(o)) {
    const objs = artObjects(art, { widthMm: 78, edits: { [o.index]: { kind } } });
    assert.ok(objs.some((x) => x.index === o.index), `${o.type} as ${kind}`);
    assert.ok(compile(objs).stitches.length > 100, `${o.type} as ${kind} compiles`);
  }
  // every field has a default inside its own range
  for (const fs of Object.values(FIELDS)) for (const f of fs) if (f.min != null) assert.ok(f.def >= f.min && f.def <= f.max, f.key);
});

import { read, write } from "../src/engine/formats/index.js";
test("appliqué: placement, stop, tack-down inside it, stop, satin cover; stops survive every format", () => {
  const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
  const p = compileArt({ svg, widthMm: 78, edits: { 2: { kind: "applique" } } });
  const s = analyze(p);
  assert.equal(s.counts.stops, 2);
  assert.equal(analyze(compileArt({ svg, widthMm: 78 })).colours.length, s.colours.length, "no extra thread");
  // PES keeps stops; JEF, DST, EXP and VP3 write them as a break the machine pauses at (same thread)
  for (const f of ["pes", "jef", "dst", "exp", "vp3"]) {
    const t = analyze(read(write(p, f), `x.${f}`)).counts;
    assert.ok(t.stops + t.colourChanges >= s.counts.colourChanges + 2, `${f}: ${t.stops} stops, ${t.colourChanges} changes`);
  }
});

test("contour around a hole: no gaps (every point of the shape is near a ring)", () => {
  const sh = [sq, hole];
  const rings = contourChains(sh, { spacing: 4, maxRings: 400 }).flat();
  let worst = 0;
  for (let x = 5; x < 300; x += 7) for (let y = 5; y < 200; y += 7) {
    if (!inside(sh, [x, y])) continue;
    let m = Infinity;
    for (const r of rings) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; const dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l2)); m = Math.min(m, Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy)); }
    worst = Math.max(worst, m);
  }
  assert.ok(worst <= 4, `farthest point from a ring: ${(worst / 10).toFixed(2)} mm`);
});

test("insetShape: an even inset, also round small corners", () => {
  const [r] = insetShape([sq], 6);
  for (const p of r) {
    const d = Math.min(p[0], 300 - p[0], p[1], 200 - p[1]);
    assert.ok(d > 4.5 && d < 7.5 || (p[0] < 12 || p[0] > 288) && (p[1] < 12 || p[1] > 188), `point ${p.map(Math.round)} is ${d.toFixed(1)} in`);
  }
});

import { meanderLoops } from "../src/engine/stitches/meander.js";
test("meander: one closed line inside the shape, the same for the same seed, new for a new one", () => {
  const sh = [sq, hole];
  const a = meanderLoops(sh, { scale: 30, seed: 1 }), b = meanderLoops(sh, { scale: 30, seed: 1 }), c = meanderLoops(sh, { scale: 30, seed: 2 });
  assert.equal(a.length, 1);
  assert.ok(a[0].every((p) => inside(sh, p)), "inside the shape and out of the hole");
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  const s = analyze(compile([{ type: "meander", shape: sh, color: 0 }]));
  assert.equal(s.counts.trims, 1);
});

test("ripple: wide rings (2.5 mm) through the contour engine", () => {
  const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
  const r = analyze(compileArt({ svg, widthMm: 78, edits: { 2: { kind: "ripple" } } })).counts.stitches;
  const c = analyze(compileArt({ svg, widthMm: 78, edits: { 2: { kind: "contour" } } })).counts.stitches;
  assert.ok(r < c, `ripple ${r} lighter than contour ${c}`);
});
