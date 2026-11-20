// Copying a style in src/art.js: copy and paste stitch settings, the eyedropper, select same style.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readArt, artObjects, styleOf, withStyle, sameStyle } from "../src/art.js";

const art = readArt(readFileSync(new URL("../src/samples/logo.svg", import.meta.url), "utf8"));
const fills = art.objects.filter((o) => o.type === "fill").map((o) => o.index);
const run = art.objects.find((o) => o.type === "run").index, satin = art.objects.find((o) => o.type === "satin").index;
const ob = (i) => art.objects[i];

test("styleOf and withStyle: a fill's style pasted onto another fill sews it the same way; the rest of its edits stay", () => {
  const [a, b] = fills;
  const ea = { kind: "contour", settings: { spacing: 0.6 }, color: 0xff0000 };
  const style = styleOf(ob(a), ea);
  assert.deepEqual(style, { kind: "contour", settings: { spacing: 0.6 } });
  const eb = withStyle(ob(b), { m: [1, 0, 0, 1, 5, 5], color: 0x00ff00, settings: { angle: 30 } }, style);
  assert.deepEqual(eb, { m: [1, 0, 0, 1, 5, 5], color: 0x00ff00, kind: "contour", settings: { spacing: 0.6 } });
  const sewn = artObjects(art, { widthMm: 78, edits: { [b]: eb } }).find((x) => x.index === b);
  assert.equal(sewn.type, "contour");
  assert.equal(sewn.options.spacing, 6);
  // the copy is its own: changing it does not change the style copied
  eb.settings.spacing = 1;
  assert.equal(style.settings.spacing, 0.6);
});

test("withStyle: an object's own kind is left unset; a style the shape can't take is refused", () => {
  const [a, b] = fills;
  assert.deepEqual(withStyle(ob(b), { kind: "outline" }, styleOf(ob(a), {})), {});
  assert.equal(withStyle(ob(run), {}, styleOf(ob(a), {})), null); // a line can't be a tatami fill
  assert.deepEqual(withStyle(ob(run), {}, styleOf(ob(satin), { settings: { spacing: 0.5 } })), { kind: "satin", settings: { spacing: 0.5 } });
  assert.equal(withStyle(ob(a), {}, null), null);
});

test("sameStyle: same kind and settings, a setting left at its default counting as set to it", () => {
  const [a, b] = fills;
  assert.ok(sameStyle(ob(a), {}, ob(b), {}));
  assert.ok(sameStyle(ob(a), { settings: { angle: 0 } }, ob(b), {}));
  assert.ok(!sameStyle(ob(a), { settings: { angle: 45 } }, ob(b), {}));
  assert.ok(!sameStyle(ob(a), { kind: "contour" }, ob(b), {}));
  assert.ok(sameStyle(ob(run), { kind: "satin" }, ob(satin), {}));
  assert.ok(!sameStyle(ob(run), {}, ob(a), {}));
});
