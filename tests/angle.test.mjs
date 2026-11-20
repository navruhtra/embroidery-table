// The Angle tool in src/art.js: a line dragged across a fill sets its rows to run along that line on screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, artObjects, rowAngleFor } from "../src/art.js";

const art = readArt(readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8"));
const f = art.objects.findIndex((o) => o.type === "fill");
/** The difference of two row angles as lines (mod 180), in degrees. */
const lineGap = (a, b) => { const d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };

test("rowAngleFor: the rows sewn run along the line dragged, whatever the turn, mirror and the object's own matrix", () => {
  const r = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const cases = [
    { widthMm: 78 },
    { widthMm: 60, turn: 90 },
    { widthMm: 90, turn: 270, mirror: true },
    { widthMm: 78, edits: { [f]: { m: [0.8, 0.6, -0.6, 0.8, 120, -40] } } }, // turned about 37°
    { widthMm: 78, mirror: true, edits: { [f]: { m: [1.5, 0, 0, 0.7, 0, 0] } } }, // stretched unevenly
  ];
  for (const o of cases) for (const screen of [0, 20, 45, 90, 133, -60]) {
    const [dx, dy] = r(screen), a = rowAngleFor(art, o, f, dx * 50, dy * 50);
    assert.ok(a > -90 && a <= 90, `${a} in range`);
    const edits = { ...(o.edits ?? {}), [f]: { ...(o.edits?.[f] ?? {}), settings: { angle: a } } };
    const sewn = artObjects(art, { ...o, edits }).find((x) => x.index === f);
    assert.ok(lineGap(sewn.options.angle, screen) < 0.2, `${JSON.stringify(o)}: dragged ${screen}°, rows at ${sewn.options.angle}°`);
  }
});

test("rowAngleFor: rows are lines (a drag either way gives the same setting); no line, no angle", () => {
  const o = { widthMm: 78 };
  assert.equal(rowAngleFor(art, o, f, 10, 10), 45);
  assert.equal(rowAngleFor(art, o, f, -10, -10), 45);
  assert.equal(rowAngleFor(art, o, f, 0, 10), 90);
  assert.equal(rowAngleFor(art, o, f, 0, -10), 90);
  assert.equal(rowAngleFor(art, o, f, -10, 0), 0);
  assert.equal(rowAngleFor(art, o, f, 0, 0), null);
});
