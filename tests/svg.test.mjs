// SVG import: units, transforms, curves, styles, fill rules, and the stitch type each element becomes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { svgToObjects, parsePath, parseTransform, parseColor } from "../src/engine/svg.js";
import { compile } from "../src/engine/compile.js";
import { area, bounds } from "../src/engine/geom.js";
import { STITCH } from "../src/engine/pattern.js";

const wrap = (inner, attrs = 'width="100mm" height="100mm" viewBox="0 0 100 100"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test("units: viewBox scaled to width/height in mm; px at 96 per inch without a viewBox", () => {
  const a = svgToObjects(wrap('<rect x="10" y="10" width="20" height="20"/>')).objects[0];
  assert.deepEqual(bounds(a.shape[0]), [100, 100, 300, 300]); // 1 user unit = 1 mm = 10 units
  const b = svgToObjects('<svg xmlns="http://www.w3.org/2000/svg"><rect width="96" height="96"/></svg>').objects[0];
  near(bounds(b.shape[0])[2], 254, 0.01, "96 px = 25.4 mm");
});

test("transforms nest: translate, scale, rotate about a point, matrix", () => {
  const o = svgToObjects(wrap('<g transform="translate(10 0)"><rect transform="scale(2)" width="5" height="5"/></g>')).objects[0];
  assert.deepEqual(bounds(o.shape[0]), [100, 0, 200, 100]);
  const r = parseTransform("rotate(90 10 10)");
  const p = [r[0] * 20 + r[2] * 10 + r[4], r[1] * 20 + r[3] * 10 + r[5]];
  near(p[0], 10, 1e-9, "x"); near(p[1], 20, 1e-9, "y");
});

test("path curves and arcs: a circle drawn with two arcs has the circle's area", () => {
  const [sub] = parsePath("M 0 50 A 50 50 0 1 0 100 50 A 50 50 0 1 0 0 50 Z", 0.02);
  near(Math.abs(area(sub.pts)), Math.PI * 2500, Math.PI * 2500 * 0.002, "area");
  const [c] = parsePath("M0 0 C 0 100, 100 100, 100 0");
  near(Math.max(...c.pts.map((p) => p[1])), 75, 0.5, "cubic peak");
  const subs = parsePath("M0 0 l10 0 l0 10 z m20 0 h10 v10 h-10 z");
  assert.equal(subs.length, 2);
  assert.deepEqual(subs[1].pts[0], [20, 0]); // relative move after close starts at the subpath start
});

test("stitch type by paint: fill -> fill; stroke >= 1 mm -> satin at its width; thinner -> run", () => {
  const { objects } = svgToObjects(wrap('<path d="M10 10 H90" stroke="#ff0000" stroke-width="3" fill="none"/><path d="M10 20 H90" stroke="red" stroke-width="0.5"/><circle cx="50" cy="60" r="20" fill="#00f"/>'));
  assert.deepEqual(objects.map((o) => o.type), ["satin", "run", "fill"]);
  assert.equal(objects[0].width, 30);
  assert.equal(objects[0].color, 0xff0000);
  assert.equal(objects[2].color, 0x0000ff);
});

test("styles, inheritance and hidden things", () => {
  const { objects } = svgToObjects(wrap('<g style="fill:#123456"><rect width="10" height="10"/><rect width="5" height="5" fill="none" stroke="#000" stroke-width="0.2"/></g><rect width="5" height="5" display="none"/><rect width="5" height="5" opacity="0"/><defs><rect width="5" height="5"/></defs>'));
  assert.deepEqual(objects.map((o) => `${o.type}:${o.color.toString(16)}`), ["fill:123456", "run:0"]);
});

test("colours: hex, short hex, rgb(), names, gradient's first stop", () => {
  assert.equal(parseColor("#abc"), 0xaabbcc);
  assert.equal(parseColor("rgb(11, 49, 98)"), 0x0b3162);
  assert.equal(parseColor("navy"), 0x000080);
  assert.equal(parseColor("none"), null);
  const { objects } = svgToObjects(wrap('<defs><linearGradient id="g"><stop stop-color="#b41943"/></linearGradient></defs><rect width="9" height="9" fill="url(#g)"/>'));
  assert.equal(objects[0].color, 0xb41943);
});

test("fill rules: evenodd keeps the inner ring as a hole; nonzero drops a same-direction inner ring", () => {
  const ring = "M0 0 H60 V60 H0 Z", innerSame = "M20 20 H40 V40 H20 Z", innerOpp = "M20 20 V40 H40 V20 Z";
  const eo = svgToObjects(wrap(`<path d="${ring} ${innerSame}" fill-rule="evenodd"/>`)).objects[0];
  assert.equal(eo.shape.length, 2);
  const nzSame = svgToObjects(wrap(`<path d="${ring} ${innerSame}"/>`)).objects[0];
  assert.equal(nzSame.shape.length, 1);
  const nzOpp = svgToObjects(wrap(`<path d="${ring} ${innerOpp}"/>`)).objects[0];
  assert.equal(nzOpp.shape.length, 2);
});

test("the feature test art imports and compiles; size as drawn", () => {
  const r = svgToObjects(readFileSync(new URL("../test-files/art/logo-features.svg", import.meta.url), "utf8"));
  assert.equal(r.widthMm, 80);
  assert.equal(r.objects.length, 10);
  const p = compile(r.objects);
  assert.ok(p.count(STITCH) > 2000);
  const [a, b, c, d] = p.sewnBounds();
  near((c - a) / 10, 78.4, 0.5, "width mm (ZigZag: 78.3)");
  near((d - b) / 10, 58.3, 0.5, "height mm (ZigZag: 58.3)");
});
