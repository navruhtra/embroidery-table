// Machine profiles in use: which file to write for a machine, how to write it, whether a design will load and fit,
// and how long it runs there.
//
// Profiles are in machines.data.js (research of 2026-11-20, docs/MACHINES.md). What is not known is null, and the
// checks say so rather than guess. Timings for colour changes and trims are assumptions by machine class (no maker
// publishes them); a shop overrides them.

import { MACHINES } from "./machines.data.js";
import { write } from "./formats/index.js";
import { writeInf } from "./formats/inf.js";
import { analyze, fitsHoop } from "./stats.js";
import { STITCH, JUMP, TRIM, COLOR_CHANGE } from "./pattern.js";

export { MACHINES };

/** Formats this engine writes, in machine-file names. */
export const WRITABLE = ["DST", "PES", "PEC", "EXP", "JEF", "VP3", "U01", "XXX"];

/**
 * Assumed seconds per colour change and trim, and speed when a profile has none, by class. On a single-needle
 * machine a colour change is a rethread by hand.
 */
export const CLASS_DEFAULTS = {
  home: { changeSeconds: 60, trimSeconds: 4, spm: 700 },
  "multi-needle": { changeSeconds: 6, trimSeconds: 3, spm: 1000 },
  commercial: { changeSeconds: 5, trimSeconds: 3, spm: 1000 },
};

export function getMachine(id) {
  return MACHINES.find((m) => m.id === id) ?? null;
}

/** The file to write for a machine: its preferred format if we write it, else the first it reads that we write. */
export function formatFor(machine) {
  const reads = (machine.formats ?? []).map((f) => f.toUpperCase());
  if (machine.preferredFormat && WRITABLE.includes(machine.preferredFormat.toUpperCase()) && reads.includes(machine.preferredFormat.toUpperCase()))
    return machine.preferredFormat.toUpperCase();
  return reads.find((f) => WRITABLE.includes(f)) ?? null;
}

/** Trims written as N jumps: the machine's jump-trim count where known, else 3 (the common default). */
export const jumpsForTrim = (machine) => machine?.trim?.jumps ?? 3;

/**
 * The files to give a machine: [{name, bytes, note?}]. Bernina home machines also get the .INF colour file (their
 * EXP has no colours); the .BMP preview Bernina also uses is not written (its layout is not documented).
 */
export function exportFor(pattern, machine, baseName = "design") {
  const fmt = formatFor(machine);
  if (!fmt) throw new Error(`${machine.brand} ${machine.model}: no format we can write (reads ${(machine.formats ?? []).join(", ") || "unknown"})`);
  // File names: 8 letters and digits, no spaces, safest for USB on every machine.
  const safe = baseName.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 8) || "design";
  const ext = fmt.toLowerCase();
  const files = [{ name: `${safe}.${ext}`, bytes: write(pattern, ext, ext === "dst" ? { trimAt: jumpsForTrim(machine) } : ext === "jef" ? { trims: true, trimAt: jumpsForTrim(machine) } : undefined) }];
  if (ext === "exp" && /bernina/i.test(machine.brand)) {
    files.push({ name: `${safe}.inf`, bytes: writeInf(pattern) });
    files.push({ name: `${safe}.bmp`, bytes: null, note: "Bernina pairs EXP and INF with a .BMP preview; not written, as its layout is undocumented (untested on a machine whether it is needed)" });
  }
  return files;
}

/** The hoop to use: the smallest standard hoop the design fits (cap frames only when cap is asked), or null. */
export function bestHoop(machine, widthMm, heightMm, cap = false) {
  const hoops = (machine.hoops ?? []).filter((h) => !!h.cap === cap && h.wMm && h.hMm);
  const fit = hoops.filter((h) => fitsHoop(widthMm, heightMm, { w: h.wMm, h: h.hMm }));
  // Standard hoops first (smallest that fits); optional and special frames, and "max field" entries, only after.
  const special = (h) => /\bopt\b|cylinder|sleeve|border|quilt|clamp|compact|tubular|pantograph|max field|per-head|turnable|sash/i.test(h.name);
  fit.sort((a, b) => special(a) - special(b) || a.wMm * a.hMm - b.wMm * b.hMm);
  return fit[0] ?? null;
}

/**
 * The production report for one machine: analyze() at the machine's speed (cap speed for caps) and class timings,
 * plus checks against the machine. Each check: {id, level: 'high'|'warn'|'info', text}.
 * @param {import('./pattern.js').Pattern} pattern
 * @param {object} machine a profile
 * @param {{cap?: boolean, changeSeconds?: number, trimSeconds?: number, spm?: number}} [o]
 */
export function machineReport(pattern, machine, o = {}) {
  const cls = CLASS_DEFAULTS[machine.class] ?? CLASS_DEFAULTS.commercial;
  const spm = o.spm ?? (o.cap ? machine.maxSpmCap ?? (machine.maxSpm ? Math.round(machine.maxSpm * 0.8) : null) : machine.maxSpm) ?? cls.spm;
  const stats = analyze(pattern, {
    spm,
    changeSeconds: o.changeSeconds ?? cls.changeSeconds,
    trimSeconds: o.trimSeconds ?? cls.trimSeconds,
    longStitchMm: machine.maxStitchMm ?? 12.1,
    shortStitchMm: machine.minStitchMm ?? 0.3,
  });
  const checks = [];
  const name = `${machine.brand} ${machine.model}`;
  const fmt = formatFor(machine);
  if (!fmt) checks.push({ id: "format", level: "high", text: `${name} reads ${(machine.formats ?? []).join(", ") || "no known format"}; none of these is written here.` });
  if (machine.maxStitchesPerFile && stats.counts.stitches > machine.maxStitchesPerFile)
    checks.push({ id: "stitch-limit", level: "high", text: `${stats.counts.stitches} stitches; ${name} takes at most ${machine.maxStitchesPerFile} per design.` });
  const changes = stats.counts.colourChanges + stats.counts.stops;
  if (machine.maxColorChanges != null && changes > machine.maxColorChanges)
    checks.push({ id: "colour-limit", level: "high", text: `${changes} colour changes; ${name} takes at most ${machine.maxColorChanges} per design.` });
  const hoop = bestHoop(machine, stats.widthMm, stats.heightMm, !!o.cap);
  if (!hoop) {
    const any = (machine.hoops ?? []).some((h) => !!h.cap === !!o.cap);
    checks.push({ id: "hoop", level: any ? "high" : "warn", text: any ? `${stats.widthMm} x ${stats.heightMm} mm fits no ${o.cap ? "cap frame" : "hoop"} listed for ${name}.` : `No ${o.cap ? "cap frame" : "hoop"} sizes are known for ${name}; check the design fits.` });
  }
  if (machine.needles === 1 && changes > 0)
    checks.push({ id: "rethreads", level: "info", text: `Single needle: ${changes} rethread${changes > 1 ? "s" : ""} by hand (counted at ${cls.changeSeconds} s each).` });
  const distinct = new Set(stats.colours.map((c) => c.thread.color)).size;
  if (machine.needles > 1 && distinct > machine.needles)
    checks.push({ id: "needles", level: "warn", text: `${distinct} thread colours on ${machine.needles} needles: ${distinct - machine.needles} must be rethreaded during the run.` });
  if (fmt === "DST") {
    checks.push({ id: "dst-colours", level: "info", text: "DST carries no colours: key the needle order in at the machine (see the colour list)." });
    const j = machine.trim?.jumps;
    checks.push({ id: "dst-trims", level: j ? "info" : "warn", text: j ? `Trims are written as ${jumpsForTrim(machine)} jumps; ${name} trims on ${j} (check the machine's jump-trim setting).` : `Trims are written as 3 jumps; ${name}'s jump-trim setting is not known: set it to trim on 3 jumps, or trims will not happen.` });
  }
  if (machine.trim?.method === "none" && stats.counts.trims > 0)
    checks.push({ id: "no-trimmer", level: "warn", text: `${name} has no automatic trimmer: ${stats.counts.trims} cut${stats.counts.trims > 1 ? "s" : ""} by hand.` });
  // Uploaded files: long travel without a cut becomes 3+ DST records and can trim where none was meant.
  const travel = untrimmedLongJumps(pattern);
  if (fmt === "DST" && travel)
    checks.push({ id: "travel-trims", level: "warn", text: `${travel} jump${travel > 1 ? "s" : ""} over 24.2 mm without a cut: written as 3+ DST records, a machine set to trim on 3 jumps will cut there.` });
  return { machine: { id: machine.id, name, class: machine.class, needles: machine.needles }, format: fmt, hoop, spm, stats, checks: [...checks, ...stats.checks.filter((c) => c.id !== "hoop")] };
}

/** Jumps (runs of jumps) longer than 24.2 mm with no cut before them. */
function untrimmedLongJumps(pattern) {
  let n = 0, x = 0, y = 0, run = 0, cut = false;
  for (const [sx, sy, cmd] of pattern.stitches) {
    if (cmd === JUMP) run += Math.hypot(sx - x, sy - y);
    else {
      if (run > 242 && !cut) n++;
      run = 0;
      cut = cmd === TRIM || cmd === COLOR_CHANGE;
      if (cmd === STITCH) cut = false;
    }
    x = sx;
    y = sy;
  }
  return n;
}

/** Profiles grouped by brand, for a picker. */
export function machinesByBrand() {
  const out = {};
  for (const m of MACHINES) (out[m.brand] ??= []).push({ id: m.id, model: m.model, class: m.class });
  return out;
}
