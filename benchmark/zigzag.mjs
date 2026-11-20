// Our engine against ZigZag (zigzag.diy, Apache-2.0) on the same art. ZigZag is not bundled: build its CLI
// (cargo build --release --bin zigzag in a clone of github.com/simpsoka/zigzag) and set ZIGZAG to the binary.
//   ZIGZAG=/path/to/zigzag node benchmark/zigzag.mjs [outDir]
// For each design in benchmark/zigzag-designs.mjs: the SVG fed to ZigZag, both DSTs, a side-by-side PNG
// (needs playwright), and a table of stitches, cuts (ours: cuts beyond colour changes and the last; ZigZag: its
// own info count) and thread layers.
// objects: [{type:"fill", shape:[outerRing, ...holeRings], color:0xRRGGBB, options?},
//           {type:"satin", center:[[x,y],...], width, color, options?} | {type:"satin", railA, railB, color},
//           {type:"run", path:[[x,y],...], color, options?}]
// Units 0.1 mm, y down; the SVG canvas is 0..1100 x 0..900 (110 x 90 mm) unless opts.size = [w, h].
// Our side uses ZigZag's "standard" fabric values (fill spacing 0.25 mm, no fill pull comp, satin pull 0.15 mm).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require("playwright")); } catch { /* no pictures */ }
const E = new URL("../src/engine/", import.meta.url).href;
const { compile } = await import(E + "compile.js");
const { toSvg } = await import(E + "render.js");
const { analyze } = await import(E + "stats.js");
const { read, write } = await import(E + "formats/index.js");
const { STITCH, JUMP, TRIM, COLOR_CHANGE } = await import(E + "pattern.js");
export const ZZ = process.env.ZIGZAG ?? "zigzag";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
const ring = (r) => "M" + r.map((p) => p.map((v) => (+v).toFixed(1)).join(",")).join("L") + "Z";
const line = (r) => "M" + r.map((p) => p.map((v) => (+v).toFixed(1)).join(",")).join("L");
export function toSvgArt(objs, [w, h] = [1100, 900]) {
  const els = objs.map((o) => {
    if (o.type === "fill") return `<path d="${o.shape.map(ring).join("")}" fill="${hex(o.color)}" fill-rule="evenodd"/>`;
    if (o.type === "satin" && o.center) return `<path d="${line(o.center)}" fill="none" stroke="${hex(o.color)}" stroke-width="${o.width}"/>`;
    if (o.type === "satin") return `<path d="${ring([...o.railA, ...o.railB.slice().reverse()])}" fill="${hex(o.color)}"/>`;
    if (o.type === "run") return `<path d="${line(o.path)}" fill="none" stroke="${hex(o.color)}" stroke-width="3"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w / 10}mm" height="${h / 10}mm" viewBox="0 0 ${w} ${h}">${els.join("")}</svg>`;
}
export const matched = (objs) => objs.map((o) => ({ ...o, options: { ...(o.type === "fill" ? { spacing: 2.5, pullComp: 0 } : o.type === "satin" ? { pullComp: 1.5 } : {}), ...o.options } }));
let browser;
export async function compare(name, objs, opts = {}) {
  const out = opts.outDir ?? "/tmp"; mkdirSync(out, { recursive: true });
  const svg = `${out}/${name}.svg`; writeFileSync(svg, toSvgArt(objs, opts.size));
  let zz = null, zzInfo = null, zzError = null;
  try {
    execFileSync(ZZ, ["convert", svg, "-o", `${out}/${name}.zz.dst`], { stdio: "pipe", timeout: 120000 });
    zz = read(new Uint8Array(readFileSync(`${out}/${name}.zz.dst`)), "x.dst");
    const r = spawnSync(ZZ, ["info", svg], { encoding: "utf8", timeout: 120000 });
    const info = (r.stdout || "") + (r.stderr || "");
    const m = /(\d+) stitches, (\d+) colors?, (\d+) trims?/.exec(info);
    zzInfo = m ? { stitches: +m[1], colours: +m[2], trims: +m[3] } : info.slice(0, 300);
  } catch (e) { zzError = String(e.stderr || e.message).slice(0, 500); }
  let ours = null, oursError = null, ms = 0;
  try { const t = Date.now(); ours = compile(matched(objs), opts.compile); ms = Date.now() - t; writeFileSync(`${out}/${name}.ours.dst`, write(ours, "dst")); }
  catch (e) { oursError = String(e.stack || e).slice(0, 800); }
  const summary = (p) => { const s = analyze(p); return { stitches: s.counts.stitches, trims: p.count(TRIM), colourChanges: p.count(COLOR_CHANGE), jumps: p.count(JUMP), threadM: s.threadM, runSec: s.runSeconds, maxLayers: s.density.maxLayers, checks: s.checks.map((c) => `${c.id}:${c.count ?? ""}`) }; };
  const res = { name, ours: ours ? { ...summary(ours), ms, extraTrims: ours.count(TRIM) - ours.count(COLOR_CHANGE) - 1 } : { error: oursError }, zigzag: zz ? { ...summary(zz), info: zzInfo } : { error: zzError } };
  // Side-by-side picture: ZigZag left, ours right (both drawn by our renderer).
  if (!chromium) return res;
  browser ??= await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  const cell = (t, p) => `<div><div>${t}</div>${p ? toSvg(p, { width: 480 }) : "<pre>error</pre>"}</div>`;
  await pg.setContent(`<body style="margin:0;font:13px sans-serif;display:grid;grid-template-columns:490px 490px;gap:8px;padding:8px;background:#fff">${cell(name + ": ZigZag", zz)}${cell(name + ": ours", ours)}</body>`);
  await pg.screenshot({ path: `${out}/${name}.png`, fullPage: true }); await pg.close();
  res.png = `${out}/${name}.png`;
  return res;
}
export async function done() { if (browser) await browser.close(); }
export { compile, analyze, read, write, toSvg };

// Run directly: every design in zigzag-designs.mjs.
if (import.meta.url === new URL(process.argv[1], "file://").href) {
  const { designs } = await import("./zigzag-designs.mjs");
  const outDir = process.argv[2] ?? "benchmark/zigzag-out";
  const rows = [];
  for (const [name, objs] of Object.entries(designs)) {
    const r = await compare(name, objs, { outDir });
    rows.push({ design: name, ours_stitches: r.ours.stitches, ours_cuts: r.ours.extraTrims, zigzag_stitches: r.zigzag.stitches, zigzag_cuts: r.zigzag.info?.trims, ours_layers: r.ours.maxLayers, zigzag_layers: r.zigzag.maxLayers, ours_ms: r.ours.ms });
  }
  console.table(rows);
  await done();
}
