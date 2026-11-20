// Job sheet: one printable page for the operator. Preview, size, stitches, the colour sequence with needle numbers
// and the nearest catalogue thread, thread per colour, trims, hoop, machine, run time, blanks (or values) for fabric,
// stabiliser, placement, needle and thread weight, and the pre-flight result.
//
// Returns self-contained HTML (inline SVG and CSS, no scripts), so it prints from a browser, saves as PDF, or goes
// in an e-mail. Bobbin thread is an assumption (bobbinRatio of top thread; no published source), shown as such.

import { analyze } from "./stats.js";
import { toSvg } from "./render.js";
import { machineReport, formatFor } from "./machines.js";
import { read, write } from "./formats/index.js";
import { preflight } from "./preflight.js";
import { PEC, JEF, nearest } from "./threads.js";

export const JOBSHEET_DEFAULTS = { bobbinRatio: 1 / 3, title: "Job sheet" };

const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Needle per colour block: each distinct colour gets the next needle in order of first use; a colour used again
 * keeps its needle. On a single-needle machine every block is needle 1 (a rethread).
 */
export function needlePlan(threads, needles) {
  const byColour = new Map();
  return threads.map((t) => {
    if (needles === 1) return 1;
    if (!byColour.has(t.color)) byColour.set(t.color, byColour.size + 1);
    const n = byColour.get(t.color);
    return needles && n > needles ? null : n;
  });
}

/**
 * @param {import('./pattern.js').Pattern} pattern
 * @param {{name?: string, machine?: object, cap?: boolean, notes?: Record<string,string>, preflight?: object,
 *          bobbinRatio?: number, date?: string, quantity?: number}} [o]
 * @returns {string} HTML
 */
export function jobSheet(pattern, o = {}) {
  const opt = { ...JOBSHEET_DEFAULTS, ...o };
  const m = opt.machine;
  const rep = m ? machineReport(pattern, m, { cap: !!opt.cap }) : null;
  const stats = rep?.stats ?? analyze(pattern);
  // Pre-flight on the file as the machine will read it, when the machine is known.
  const fmt = m ? formatFor(m)?.toLowerCase() : null;
  const pf = opt.preflight ?? preflight(fmt ? read(write(pattern, fmt), `x.${fmt}`) : pattern, { machine: m, cap: !!opt.cap });
  const threads = pattern.threadsForBlocks();
  const needles = needlePlan(threads, m?.needles ?? null);
  const palette = m && /janome|elna/i.test(m.brand) ? { name: "Janome", list: JEF } : { name: "Brother", list: PEC };
  const topM = stats.threadM;
  const run = stats.runSeconds;
  const qty = opt.quantity ?? 1;
  const notes = { Fabric: "", Stabiliser: "", Placement: "", Needle: "", "Thread weight": "", ...(opt.notes ?? {}) };
  const rows = stats.colours.map((c, i) => {
    const t = c.thread, idx = nearest(t.color, palette.list), cat = palette.list[idx];
    return `<tr><td>${i + 1}</td><td>${needles[i] ?? "—"}</td><td><span class="sw" style="background:${hex(t.color)}"></span>${hex(t.color)}</td>
<td>${esc(t.description && t.description !== "Filler" ? t.description : "")}</td><td>${cat ? `${palette.name} ${esc(cat[2])} ${esc(cat[1])}` : ""}</td>
<td class="n">${c.stitches.toLocaleString("en-US")}</td><td class="n">${c.threadM.toFixed(2)}</td></tr>`;
  }).join("\n");
  const faults = pf.faults.filter((f) => f.level !== "info");
  const infos = pf.faults.filter((f) => f.level === "info");
  const machineChecks = (rep?.checks ?? []).filter((c) => c.level !== "info" && !pf.faults.some((f) => f.id === c.id));
  const facts = [
    ["Size", `${stats.widthMm} × ${stats.heightMm} mm (${(stats.widthMm / 25.4).toFixed(2)} × ${(stats.heightMm / 25.4).toFixed(2)} in)`],
    ["Stitches", stats.counts.stitches.toLocaleString("en-US")],
    ["Colours", `${stats.colours.length} block${stats.colours.length === 1 ? "" : "s"}, ${new Set(threads.map((t) => t.color)).size} thread${new Set(threads.map((t) => t.color)).size === 1 ? "" : "s"}`],
    ["Trims", stats.counts.trims],
    ["Machine", m ? `${esc(m.brand)} ${esc(m.model)}${opt.cap ? " (cap)" : ""}` : "not set"],
    ["Hoop", rep?.hoop ? esc(rep.hoop.name) : m ? "none fits" : "not set"],
    ["Run time", `about ${mmss(run)} each${qty > 1 ? `, ${mmss(run * qty)} for ${qty}` : ""} at ${stats.options.spm} spm`],
    ["Top thread", `${topM.toFixed(2)} m`],
    ["Bobbin", `about ${(topM * opt.bobbinRatio).toFixed(2)} m (assumed ${Math.round(opt.bobbinRatio * 100)}% of top thread; set your own)`],
  ];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(opt.title)}: ${esc(opt.name ?? "design")}</title>
<style>
:root{--ink:#0b3162;--line:#c9cfdb;--muted:#5b6170;--bad:#b41943;--ok:#1f6f43}
body{margin:0;background:#fff;color:#111;font:13px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.page{max-width:780px;margin:0 auto;padding:20px}
h1{font-size:18px;margin:0;color:var(--ink);letter-spacing:.5px}
.sub{color:var(--muted);margin:2px 0 14px}
.top{display:grid;grid-template-columns:300px 1fr;gap:18px;align-items:start}
.prev svg{width:100%;height:auto;border:1px solid var(--line)}
table{border-collapse:collapse;width:100%}
.facts td{padding:3px 6px;border-bottom:1px solid var(--line);vertical-align:top}
.facts td:first-child{color:var(--muted);width:90px}
h2{font-size:13px;letter-spacing:1px;text-transform:uppercase;color:var(--ink);margin:18px 0 6px}
.seq th,.seq td{padding:4px 6px;border-bottom:1px solid var(--line);text-align:left}
.seq th{font-size:11px;color:var(--muted);font-weight:600}
.n{text-align:right}
.sw{display:inline-block;width:14px;height:14px;border:1px solid #888;vertical-align:-3px;margin-right:6px}
.verdict{display:inline-block;padding:2px 8px;border:1px solid currentColor;font-weight:700}
.ready{color:var(--ok)}.edits,.redo{color:var(--bad)}
ul{margin:4px 0;padding-left:18px}
.notes td{padding:6px;border-bottom:1px solid var(--line)}
.notes td:first-child{width:110px;color:var(--muted)}
.foot{color:var(--muted);font-size:11px;margin-top:18px}
@media (max-width:640px){.top{grid-template-columns:1fr}}
@media print{.page{padding:0}@page{margin:12mm}}
</style></head><body><div class="page">
<h1>${esc(opt.title).toUpperCase()}: ${esc(opt.name ?? "design")}</h1>
<div class="sub">${esc(opt.date ?? new Date().toISOString().slice(0, 10))}${qty > 1 ? ` · quantity ${qty}` : ""}</div>
<div class="top"><div class="prev">${toSvg(pattern, { width: 300 })}</div>
<table class="facts">${facts.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table></div>
<h2>Colour sequence${m && m.needles > 1 ? ` · ${m.needles} needles` : m?.needles === 1 ? " · single needle (rethread at each change)" : ""}</h2>
<table class="seq"><tr><th>#</th><th>Needle</th><th>Colour</th><th>Name</th><th>Nearest ${palette.name} thread</th><th class="n">Stitches</th><th class="n">Thread m</th></tr>
${rows}</table>
<h2>Pre-flight</h2>
<p><span class="verdict ${pf.verdict === "ready" ? "ready" : pf.verdict === "needs edits" ? "edits" : "redo"}">${pf.verdict.toUpperCase()}</span></p>
${faults.length ? `<ul>${faults.map((f) => `<li>${esc(f.text)}</li>`).join("")}</ul>` : "<p>No faults found in the file.</p>"}
${infos.length ? `<ul>${infos.map((f) => `<li>${esc(f.text)}</li>`).join("")}</ul>` : ""}
${rep ? `<h2>Machine settings to check</h2><ul>${[...machineChecks, ...rep.checks.filter((c) => c.level === "info" && !pf.faults.some((f) => f.id === c.id))].map((f) => `<li>${esc(f.text)}</li>`).join("") || "<li>Nothing beyond the usual setup.</li>"}</ul>` : ""}
<h2>Setup</h2>
<table class="notes">${Object.entries(notes).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v) || "&nbsp;"}</td></tr>`).join("")}</table>
<div class="foot">Embroidery Table (MIT) · run time = stitches ÷ speed + ${stats.options.changeSeconds} s per colour change + ${stats.options.trimSeconds} s per trim (assumed; time one run to calibrate) · nearest thread by colour only; check against the real spool.</div>
</div></body></html>`;
}
