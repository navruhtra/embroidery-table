// Fabric presets in src/art.js: design-wide defaults under each object's own settings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, artObjects, compileArt, FABRICS, designDefaults } from "../src/art.js";

const svg = readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8");
const art = readArt(svg);
const f = art.objects.find((o) => o.type === "fill").index, s = art.objects.find((o) => o.type === "satin").index;
const at = (objs, i) => objs.find((x) => x.index === i);

test("FABRICS: every preset has every value, in range of the panel's fields", () => {
  assert.deepEqual(Object.keys(FABRICS), ["standard", "pique", "fleece", "capStructured", "capUnstructured", "towel", "jersey"]);
  for (const [k, v] of Object.entries(FABRICS)) {
    assert.ok(v.name && v.pullComp >= 0 && v.pullComp <= 1, k);
    assert.ok(v.fillSpacing >= 0.2 && v.fillSpacing <= 1.5 && v.satinSpacing >= 0.2 && v.satinSpacing <= 1.5, k);
    assert.ok(["auto", "none", "center", "contour", "zigzag"].includes(v.satinUnderlay) && typeof v.fillUnderlay === "boolean", k);
  }
  // Wilcom's pull compensation guideline (docs/RESEARCH.md W25)
  assert.equal(FABRICS.standard.pullComp, 0.2);
  assert.equal(FABRICS.jersey.pullComp, 0.35);
  assert.equal(FABRICS.fleece.pullComp, 0.4);
});

test("standard / twill is the engine's own defaults: the same stitches as no fabric", () => {
  const a = compileArt({ svg, widthMm: 78 }), b = compileArt({ svg, widthMm: 78, fabric: "standard" });
  assert.deepEqual(b.stitches, a.stitches);
});

test("a fabric sets fills and satins; an object's own setting wins; the Fill rows choice wins for row spacing", () => {
  const fleece = artObjects(art, { widthMm: 78, fabric: "fleece" });
  assert.equal(at(fleece, f).options.pullComp, 4);
  assert.equal(at(fleece, f).options.spacing, 4.5);
  assert.equal(at(fleece, s).options.underlay, "zigzag");
  assert.equal(at(fleece, s).options.spacing, 4.5);
  const own = artObjects(art, { widthMm: 78, fabric: "fleece", edits: { [f]: { settings: { pullComp: 0.1 } } } });
  assert.equal(at(own, f).options.pullComp, 1);
  assert.equal(at(own, f).options.spacing, 4.5);
  const rows = artObjects(art, { widthMm: 78, fabric: "fleece", spacing: 3.5 });
  assert.equal(at(rows, f).options.spacing, 3.5);
  assert.equal(at(rows, f).options.pullComp, 4);
  // a fill sewn as an outline takes none of it
  assert.deepEqual(designDefaults("outline", { fabric: "fleece" }), {});
  assert.deepEqual(designDefaults("fill", { fabric: "nonsense" }), {});
});

test("every fabric stitches; open fabrics take fewer stitches than tight ones", () => {
  const n = Object.fromEntries(Object.keys(FABRICS).map((k) => [k, compileArt({ svg, widthMm: 78, fabric: k }).stitches.length]));
  assert.ok(n.fleece < n.standard && n.standard < n.towel, JSON.stringify(n));
});
