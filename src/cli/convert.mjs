#!/usr/bin/env node
// Embroidery Table from the command line.
//   node src/cli/convert.mjs art.svg -o logo.dst -o logo.pes [-o preview.svg] [--spacing 0.4]
//   node src/cli/convert.mjs old.dst -o old.pes          machine files convert too
//   node src/cli/convert.mjs logo.svg                    report only
//   node src/cli/convert.mjs logo.svg --machine brother-pr680w [--cap] [-d outdir]
//                                  the machine's file(s), its limits, hoop and run time
//   node src/cli/convert.mjs --machines                  list machine ids
//   node src/cli/convert.mjs customer.dst --preflight [--machine id] [--cap]   pre-flight a file: verdict and faults
//   node src/cli/convert.mjs logo.svg --machine id --jobsheet sheet.html [--qty 24]   a printable job sheet
// Prints the production report: size, stitches, colours, cuts, thread, run time and checks.
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { svgToObjects } from "../engine/svg.js";
import { compile } from "../engine/compile.js";
import { read, write, FORMATS } from "../engine/formats/index.js";
import { analyze } from "../engine/stats.js";
import { toSvg } from "../engine/render.js";
import { MACHINES, getMachine, machineReport, exportFor } from "../engine/machines.js";
import { preflight } from "../engine/preflight.js";
import { jobSheet } from "../engine/jobsheet.js";
import { enforceMinStitch } from "../engine/prepare.js";
import { join } from "node:path";

const args = process.argv.slice(2);
const outs = [];
let input = null, spacing = null, machineId = null, cap = false, outDir = null, doPreflight = false, sheet = null, qty = 1;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "-o") outs.push(args[++i]);
  else if (args[i] === "--spacing") spacing = parseFloat(args[++i]) * 10;
  else if (args[i] === "--machine") machineId = args[++i];
  else if (args[i] === "--cap") cap = true;
  else if (args[i] === "--preflight") doPreflight = true;
  else if (args[i] === "--jobsheet") sheet = args[++i];
  else if (args[i] === "--qty") qty = parseInt(args[++i], 10) || 1;
  else if (args[i] === "-d") outDir = args[++i];
  else if (args[i] === "--machines") {
    for (const m of MACHINES) console.log(`${m.id.padEnd(30)} ${m.brand} ${m.model} (${m.class}, ${m.needles ?? "?"} needle${m.needles === 1 ? "" : "s"}, ${m.preferredFormat})`);
    process.exit(0);
  }
  else if (args[i] === "-h" || args[i] === "--help") input = null;
  else input = args[i];
}
if (!input) {
  console.log("usage: convert.mjs <art.svg | design.dst|pes|pec|exp|jef|vp3> [-o out.dst ...] [--spacing mm]");
  process.exit(input === null && args.length ? 0 : 1);
}
const bytes = readFileSync(input);
let pattern;
if (extname(input).toLowerCase() === ".svg") {
  const { objects } = svgToObjects(bytes.toString("utf8"));
  const withSpacing = spacing ? objects.map((o) => (o.type === "fill" ? { ...o, options: { ...o.options, spacing } } : o)) : objects;
  pattern = compile(withSpacing, { onCut: process.env.EMB_TRIMS ? (c) => console.error("cut", JSON.stringify(c)) : null });
} else pattern = read(new Uint8Array(bytes), input);
for (const out of outs) {
  const ext = extname(out).slice(1).toLowerCase();
  if (ext === "svg") writeFileSync(out, toSvg(pattern));
  else if (FORMATS[ext]) writeFileSync(out, write(pattern, ext));
  else throw new Error(`cannot write .${ext}`);
  console.log(`wrote ${out}`);
}
const isArt = extname(input).toLowerCase() === ".svg";
if (doPreflight) {
  const machine = machineId ? getMachine(machineId) : null;
  const r = preflight(pattern, { machine, cap, customerFile: !isArt });
  console.log(`pre-flight: ${r.verdict.toUpperCase()} (${r.facts.widthMm} x ${r.facts.heightMm} mm, ${r.facts.stitches} stitches; safe to scale to ${r.facts.safeScale.widthMm.join("-")} mm wide)`);
  for (const f of r.faults) console.log(`  ${f.level}: ${f.text}${f.at?.length ? ` first at ${f.at.slice(0, 3).map((p) => `(${p[0]}, ${p[1]}) mm`).join(", ")}` : ""}`);
}
if (machineId && isArt) {
  // Our own designs keep to the machine's minimum stitch.
  const m = getMachine(machineId);
  if (m) pattern = enforceMinStitch(pattern, m.minStitchMm ?? 0.4).pattern;
}
if (sheet) {
  writeFileSync(sheet, jobSheet(pattern, { name: input.split(/[\\/]/).pop().replace(/\.[^.]+$/, ""), machine: machineId ? getMachine(machineId) : null, cap, quantity: qty }));
  console.log(`wrote ${sheet}`);
}
if (machineId) {
  const machine = getMachine(machineId);
  if (!machine) { console.error(`unknown machine ${machineId}; see --machines`); process.exit(1); }
  const base = input.split(/[\\/]/).pop().replace(/\.[^.]+$/, "");
  // Machine files are written only when asked for (-d dir), or when nothing else was asked.
  const dir = outDir ?? (doPreflight || sheet ? null : ".");
  for (const f of dir ? exportFor(pattern, machine, base) : []) {
    if (f.bytes) { writeFileSync(join(dir, f.name), f.bytes); console.log(`wrote ${join(dir, f.name)}`); }
    else console.log(`not written: ${f.name} (${f.note})`);
  }
  const r = machineReport(pattern, machine, { cap });
  const t = r.stats.runSeconds;
  console.log(`${r.machine.name}${cap ? " (cap)" : ""}: ${r.format}, ${r.hoop ? `hoop ${r.hoop.name}` : "no hoop fits"}, ${r.spm} spm, about ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`);
  for (const c of r.checks) console.log(`  ${c.level}: ${c.text}`);
}
const s = analyze(pattern);
const min = Math.floor(s.runSeconds / 60), sec = s.runSeconds % 60;
console.log(`${s.widthMm} x ${s.heightMm} mm, ${s.counts.stitches} stitches, ${s.colours.length} colours, ${s.counts.trims} cuts, ${s.threadM} m thread, about ${min}:${String(sec).padStart(2, "0")} at ${s.options.spm} spm`);
s.colours.forEach((c, i) => console.log(`  colour ${i + 1}: #${c.thread.color.toString(16).padStart(6, "0")}, ${c.stitches} stitches, ${c.threadM} m`));
for (const c of s.checks) console.log(`  ${c.level}: ${c.text}`);
