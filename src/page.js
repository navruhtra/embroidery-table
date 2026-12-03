// Embroidery Table page: load art or a stitch file, preview it, pick the machine, pre-flight the file as the machine
// will read it, and download the machine file and a job sheet. Everything runs in this browser; nothing is uploaded.
import { readArt, compileArt, artObjects, kindsFor, kindOf, EDIT_DEFAULTS, FIELDS, KINDS, KINDS_LATER, apply, compose, IDENTITY, linesOf, movePoints, placement, invert, withCopies, withAdded, artMatrix, rowAngleFor, styleOf, withStyle, sameStyle, FABRICS as FABRIC_TYPES, designDefaults } from "./art.js";
import { shapePoints, penPath } from "./shapes.js";
import { stepValues, gridOffsets, swatchName } from "./swatches.js";
import { orderLabels, blockLabels, designEnds } from "./order.js";
import { combine, offsetShape, simplifyRing, simplifyLine, specks } from "./paths.js";
import { designItems, groupColours, mergeThreads, geomArea } from "./design.js";
import { inside, segDist } from "./engine/geom.js";
import { guideTargets, snapMove, snapScale, nearestGuide } from "./guides.js";
import { PEC, nearest } from "./engine/threads.js";
import { Pattern, STITCH, JUMP, TRIM, STOP, COLOR_CHANGE } from "./engine/pattern.js";
import { read, write, detect } from "./engine/formats/index.js";
import { analyze, densityMap } from "./engine/stats.js";
import { toSvg } from "./engine/render.js";
import { MACHINES, getMachine, exportFor, machineReport, formatFor } from "./engine/machines.js";
import { preflight } from "./engine/preflight.js";
import { jobSheet } from "./engine/jobsheet.js";
import { enforceMinStitch } from "./engine/prepare.js";
import { projectOf, readProject, projectFileName, autosaveGet, autosaveSet, autosaveClear } from "./project.js";
import { mergeShort, addFinalTrim, addLocks, deleteBlock, moveBlock, recolourBlock, rotate90, mirror } from "./engine/fixes.js";

const $ = (id) => /** @type {any} */ (document.getElementById(id));
const store = {
  get(k, d) { try { const v = localStorage.getItem(`embtable.${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`embtable.${k}`, JSON.stringify(v)); } catch { /* private window */ } },
};
const hex = (c) => "#" + (c >>> 0).toString(16).padStart(6, "0").slice(-6);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const phone = () => window.matchMedia("(max-width:960px)").matches;

/* ───────────── State ───────────── */
const st = {
  file: null, // {name, kind: 'art'|'stitch', svg?, bytes?, format?}
  art: null, // readArt() result: natural size
  widthMm: null,
  spacing: null, // fill row spacing for the whole design, 0.1 mm (null: the fabric's)
  fabricType: FABRIC_TYPES[store.get("fabricType", "standard")] ? store.get("fabricType", "standard") : "standard", // the fabric preset (FABRICS in art.js)
  turn: 0, mirror: false, // the art turned and mirrored
  edits: {}, // per art object: {hidden, color, kind, settings}
  order: [], // art object numbers in sewing order
  copies: [], // duplicated and pasted objects: {id, of}, each with its own edits
  added: [], // drawn shapes and lines: {id, type, shape | path, color, name}, in the art's coordinates
  bridge: 0, // sew across gaps under this many mm instead of cutting (Simplify design; 0: off)
  overlaps: false, // remove overlaps: fill hidden under a later object is not sewn (0.5 mm kept under)
  ink: null, // the thread colour new shapes are drawn in
  sel: null, // the art object being edited
  pattern: null, // as loaded or compiled
  machine: getMachine(store.get("machine", "brother-5x7-se2000-pe900")) ?? MACHINES[0],
  cap: false,
  view: "thread",
  fabric: store.get("fabric", "#f4f1ea"), // the garment colour behind the thread
  units: ["in", "mm", "cm"].includes(store.get("units", "in")) ? store.get("units", "in") : "in", // inches first and the default // lengths shown in
  upto: null, // the timeline: commands drawn (null: all)
  marks: new Set(),
  step: 1,
  seen: new Set([1]),
  downloaded: false,
  job: null, // derived for the machine: {prepared, files, readBack, pf, rep, error}
  fixHist: [], // a stitch file: the patterns before each fix, to undo ({pattern, what})
  fxBlock: 0, // the colour block the Fix section works on
};

/* ───────────── Loading ───────────── */
async function loadFile(file) {
  const name = file.name || "design";
  const ext = name.toLowerCase().split(".").pop();
  const bytes = new Uint8Array(await file.arrayBuffer());
  // a project file (.embtable.json): the design and every choice made on it
  if (ext === "json" || /^\s*\{/.test(new TextDecoder().decode(bytes.subarray(0, 50)))) {
    try { return await applyProject(readProject(new TextDecoder().decode(bytes))); } catch (e) { return fail(name, e); }
  }
  hideRestore();
  const text = ext === "svg" || /^\s*(<\?xml|<svg|<!--)/.test(new TextDecoder().decode(bytes.subarray(0, 200)));
  st.marks.clear(); st.downloaded = false; view.zoom = 1; view.pan = [0, 0]; view.measure = null; renderMeasure(); st.fixHist = []; st.fxBlock = 0; fxNote = "";
  if (text) {
    const svg = new TextDecoder().decode(bytes);
    try { st.art = readArt(svg); } catch (e) { return fail(name, e); }
    st.file = { name, kind: "art", svg };
    st.turn = 0; st.mirror = false; st.edits = {}; st.copies = []; st.added = []; st.sel = null; st.bridge = 0; st.overlaps = false; dsNote = "";
    st.order = st.art.objects.map((o) => o.index);
    hist.undo = []; hist.redo = []; hist.last = null;
    st.widthMm = Math.round(st.art.widthMm);
    $("widthMm").value = st.widthMm;
    $("heightMm").value = Math.round(st.widthMm * aspect());
    await compileNow();
  } else {
    const format = detect(bytes, name);
    if (!format) return fail(name, new Error("not a stitch file this table reads (DST, PES, PEC, EXP, JEF, VP3, U01, XXX) or SVG"));
    try { st.pattern = read(bytes, name); } catch (e) { return fail(name, e); }
    if (!st.pattern.count(STITCH)) return fail(name, new Error("the file has no stitches"));
    st.file = { name, kind: "stitch", bytes, format };
    st.art = null;
  }
  $("baseName").value = name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 8) || "design";
  refresh();
}

function fail(name, e) {
  st.file = null; st.pattern = null; st.art = null;
  $("fileNote").textContent = `${name}: ${e && e.message ? e.message : e}`;
  refresh();
}

let worker = null, jobId = 0;
try { worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); } catch { worker = null; }
/** Compile the art at the size and density set, in the worker when there is one. */
function compileNow() {
  if (st.file?.kind !== "art") return Promise.resolve();
  commitHistory();
  const job = { svg: st.file.svg, widthMm: st.widthMm, spacing: st.spacing, fabric: st.fabricType, turn: st.turn, mirror: st.mirror, edits: st.edits, order: st.order, copies: st.copies, added: st.added, bridge: st.bridge, removeOverlaps: st.overlaps };
  const id = ++jobId;
  busy("Stitching the art…");
  const done = (p, err) => {
    if (id !== jobId) return; // a newer size was asked for
    busy(null);
    if (err) { st.pattern = null; $("fileNote").textContent = `Could not stitch the art: ${err}`; }
    else { st.pattern = p; $("fileNote").textContent = ""; }
    refresh();
  };
  return new Promise((resolve) => {
    const inline = () => setTimeout(() => { try { done(compileArt(job)); } catch (e) { done(null, e.message ?? e); } resolve(); }, 30);
    if (!worker) return inline();
    const on = (e) => {
      if (e.data.id !== id) return;
      worker.removeEventListener("message", on);
      if (e.data.error) done(null, e.data.error);
      else { const p = new Pattern(); p.stitches = e.data.stitches; p.threads = e.data.threads; p.meta = e.data.meta ?? {}; done(p); }
      resolve();
    };
    worker.addEventListener("message", on);
    worker.addEventListener("error", () => { worker = null; inline(); }, { once: true });
    worker.postMessage({ id, ...job });
  });
}

function busy(text) {
  $("busyMask").hidden = !text;
  $("busyText").textContent = text ?? "";
  document.body.classList.toggle("busy", !!text);
}

/* ───────────── The job for the machine ───────────── */
/** The file the machine gets, read back as the machine will read it, pre-flighted against the machine. */
function deriveJob() {
  const p = st.pattern, m = st.machine;
  if (!p) return null;
  const isArt = st.file?.kind === "art";
  // Our own designs keep to the machine's smallest stitch; a customer's file is checked as it is.
  const prepared = isArt ? enforceMinStitch(p, m.minStitchMm ?? 0.4).pattern : p;
  const rep = machineReport(prepared, m, { cap: st.cap });
  let files = [], readBack = prepared, error = null;
  try {
    files = exportFor(prepared, m, $("baseName").value || "design");
    readBack = read(files[0].bytes, files[0].name);
  } catch (e) { error = e.message ?? String(e); }
  const pf = preflight(readBack, { machine: m, cap: st.cap, customerFile: !isArt });
  return { prepared, rep, files, readBack, pf, error };
}

/* ───────────── Drawing ───────────── */
const cv = $("view0"), ctx = cv.getContext("2d");
/** The view: zoom (1 = the design fits), pan in canvas pixels, the tool in hand, and the last mapping drawn. */
const view = { map: null, zoom: 1, pan: [0, 0], tool: "select", needles: !!store.get("needles", false), order: !!store.get("order", false), grid: !!store.get("grid", false), rulers: store.get("rulers", true) !== false, measure: null, smart: store.get("smart", true) !== false, guides: [] };
function draw() {
  const box = cv.parentElement.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  // the square canvas fills the box inside its padding (the margin round the art), so it is never letterboxed
  const pad = getComputedStyle(cv.parentElement), bw = box.width - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight), bh = box.height - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
  const side = Math.max(120, Math.floor(Math.min(bw, bh > 0 ? bh : bw) - (bw === box.width ? 24 : 0)));
  cv.style.width = cv.style.height = `${side}px`;
  cv.width = cv.height = Math.round(side * dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  const job = st.job, p = job?.prepared;
  if (!p) return;
  const [a, b, c, d] = p.sewnBounds();
  const cx = (a + c) / 2, cy = (b + d) / 2;
  let w = c - a || 1, h = d - b || 1;
  const hoop = st.view === "hoop" ? job.rep.hoop : null;
  if (hoop) { w = Math.max(w, hoop.wMm * 10); h = Math.max(h, hoop.hMm * 10); }
  const k = ((cv.width * 0.92) / Math.max(w, h)) * view.zoom;
  const [panX, panY] = view.pan;
  const X = (x) => cv.width / 2 + (x - cx) * k + panX, Y = (y) => cv.height / 2 + (y - cy) * k + panY;
  view.map = { cx, cy, k, dpr };
  $("zoomBadge").hidden = view.zoom === 1;
  $("zoomBadge").textContent = `${Math.round(view.zoom * 100)}%`;
  const css = getComputedStyle(document.documentElement);
  // fabric: the garment colour picked, with a faint weave; the Path view is plain
  if (st.view === "path" || st.view === "density") { ctx.fillStyle = css.getPropertyValue("--surface"); ctx.fillRect(0, 0, cv.width, cv.height); }
  else drawFabric(st.fabric, dpr);
  if (hoop) {
    ctx.strokeStyle = "#8b8680"; ctx.lineWidth = Math.max(1, dpr); ctx.setLineDash([6 * dpr, 4 * dpr]);
    ctx.strokeRect(X(cx - hoop.wMm * 5), Y(cy - hoop.hMm * 5), hoop.wMm * 10 * k, hoop.hMm * 10 * k);
    ctx.setLineDash([]);
    ctx.fillStyle = "#6b5f45"; ctx.font = `${11 * dpr}px Helvetica, Arial, sans-serif`;
    ctx.fillText(`${hoop.name} · ${hoop.wMm} × ${hoop.hMm} mm field`, X(cx - hoop.wMm * 5) + 4 * dpr, Y(cy - hoop.hMm * 5) - 4 * dpr);
  }
  if (view.grid) drawGrid(dpr);
  const threads = p.threadsForBlocks();
  // the stitches, as segments per colour block, up to the timeline's point
  const blocks = [[]], jumps = [], cuts = [];
  let last = null;
  const upto = st.upto == null ? p.stitches.length : Math.min(st.upto, p.stitches.length);
  for (let i = 0; i < upto; i++) {
    const [x, y, cmd] = p.stitches[i];
    if (cmd === STITCH) {
      if (last) blocks[blocks.length - 1].push(X(last[0]), Y(last[1]), X(x), Y(y));
      last = [x, y];
      continue;
    }
    if (cmd === JUMP && last) jumps.push([last, [x, y]]);
    if (cmd === TRIM && last) cuts.push(last);
    if (cmd === COLOR_CHANGE) { blocks.push([]); last = null; continue; }
    last = cmd === JUMP ? [x, y] : null;
  }
  // 40-weight thread lies about 0.4 mm wide. Drawn as real thread when that is wide enough on screen to show.
  const tw = 4 * k;
  const real = st.view !== "path" && st.view !== "density" && tw >= 1.6 * dpr;
  ctx.globalAlpha = st.view === "density" ? 0.3 : 1; // under the density map the thread is faint
  blocks.forEach((segs, b) => {
    const colour = threads[b]?.color ?? 0;
    // in short runs, in sewing order, so later stitches lie over earlier ones (underlay under the top stitches)
    if (real) for (let i = 0; i < segs.length; i += 4 * 48) drawThread(segs.slice(i, i + 4 * 48), colour, tw);
    else {
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = st.view === "path" || st.view === "density" ? Math.max(1, dpr * 0.8) : Math.max(dpr * 0.8, tw);
      ctx.strokeStyle = hex(colour);
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 4) { ctx.moveTo(segs[i], segs[i + 1]); ctx.lineTo(segs[i + 2], segs[i + 3]); }
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  if (st.view === "density") drawDensity(X, Y, k, dpr);
  if (view.needles) drawNeedles(p, upto, X, Y, k, dpr);
  if (view.order) drawOrder(p, X, Y, dpr);
  if (st.view === "path") {
    ctx.strokeStyle = "#a60315"; ctx.lineWidth = Math.max(1, dpr); ctx.setLineDash([4 * dpr, 3 * dpr]);
    ctx.beginPath();
    for (const [s, e] of jumps) { ctx.moveTo(X(s[0]), Y(s[1])); ctx.lineTo(X(e[0]), Y(e[1])); }
    ctx.stroke(); ctx.setLineDash([]);
    const r = 3 * dpr;
    ctx.beginPath();
    for (const [x, y] of cuts) { ctx.moveTo(X(x) - r, Y(y) - r); ctx.lineTo(X(x) + r, Y(y) + r); ctx.moveTo(X(x) + r, Y(y) - r); ctx.lineTo(X(x) - r, Y(y) + r); }
    ctx.stroke();
  }
  // the object being edited: its outline, dashed
  if (st.sel != null && st.art) {
    const objs = editObjects().filter((o) => o.index === st.sel);
    ctx.lineWidth = 2 * dpr; ctx.setLineDash([5 * dpr, 4 * dpr]);
    for (const [colour, off] of [["#ffffff", 0], ["#2a2a2d", 4.5 * dpr]]) {
      ctx.strokeStyle = colour; ctx.lineDashOffset = off; ctx.beginPath();
      for (const o of objs) for (const line of o.shape ? o.shape.map((r) => [...r, r[0]]) : [o.center ?? o.path]) {
        line.forEach((q, i) => (i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // the box and its handles: eight to resize, a round one above to turn
    if (view.tool === "select") {
      const hs = handles(), box = hs.find((h) => h.id === "nw"), se = hs.find((h) => h.id === "se");
      if (box) {
        ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1 * dpr;
        ctx.strokeRect(box.x, box.y, se.x - box.x, se.y - box.y);
        const n = hs.find((h) => h.id === "n"), rot = hs.find((h) => h.id === "rot");
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(rot.x, rot.y); ctx.stroke();
        for (const h of hs) {
          ctx.fillStyle = "#ffffff"; ctx.beginPath();
          if (h.id === "rot") ctx.arc(h.x, h.y, 5 * dpr, 0, Math.PI * 2); else ctx.rect(h.x - 4 * dpr, h.y - 4 * dpr, 8 * dpr, 8 * dpr);
          ctx.fill(); ctx.stroke();
        }
      }
    }
  }
  drawGuides(dpr);
  drawDirect(dpr);
  drawEnds(dpr);
  drawDraft(dpr);
  drawPen(dpr);
  // the needle, where the timeline stops
  if (upto < p.stitches.length && upto > 0) {
    const [nx, ny] = p.stitches[upto - 1], r = 5 * dpr;
    ctx.lineWidth = 2 * dpr; ctx.strokeStyle = "#2a2a2d"; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(X(nx), Y(ny), r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(nx) - r * 2, Y(ny)); ctx.lineTo(X(nx) + r * 2, Y(ny)); ctx.moveTo(X(nx), Y(ny) - r * 2); ctx.lineTo(X(nx), Y(ny) + r * 2); ctx.stroke();
  }
  // marked faults: rings at the spots (positions are mm from the design's top-left, the same in the read-back file)
  const shown = job.pf.faults.filter((f) => st.marks.has(f.id) && f.at?.length);
  if (shown.length) {
    ctx.lineWidth = 2 * dpr; ctx.strokeStyle = "#a60315"; ctx.fillStyle = "#a6031533";
    const r = 7 * dpr;
    for (const f of shown) for (const [mx, my] of f.at) {
      const x = X(a + mx * 10), y = Y(b + my * 10);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  drawMeasure(dpr);
  drawAngle(dpr);
  if (view.rulers) drawRulers(dpr);
}
new ResizeObserver(() => draw()).observe($("square"));

/* ───────────── Density view and needle points ─────────────
   Each 2 mm square tinted by the layers of thread in it (stats.js densityMap, as the report counts them): two blues
   for ordinary coverage, then the status colours past the report's thresholds (warning: dense, check on the fabric;
   critical: too dense). Hovering a square reads its layers out. */
const DENSITY_COLOURS = ["#b7d3f6", "#3987e5", "#fab219", "#d03b3b"];
let densityCache = null;
function densityOf(p) {
  if (densityCache?.p !== p) { const m = densityMap(p); densityCache = { p, m, at: new Map(m.cells.map((c) => [`${c.i},${c.j}`, c.layers])) }; }
  return densityCache;
}
/** The colour band of a cell: none under 1 layer, 1 to 3, 3 to the warning, the warning to the high mark, past it. */
const densityBand = (v, m) => (v >= m.high ? 3 : v >= m.warn ? 2 : v >= 3 ? 1 : v >= 1 ? 0 : -1);
function drawDensity(X, Y, k, dpr) {
  const { m } = densityOf(st.job.prepared), s = m.cell * k, gap = Math.min(1 * dpr, s * 0.15);
  ctx.save(); ctx.globalAlpha = 0.78;
  for (const c of m.cells) {
    const b = densityBand(c.layers, m); if (b < 0) continue;
    ctx.fillStyle = DENSITY_COLOURS[b]; ctx.fillRect(X(c.i * m.cell), Y(c.j * m.cell), s - gap, s - gap);
  }
  ctx.restore();
  const hv = view.dHover; if (!hv) return;
  ctx.save();
  ctx.strokeStyle = "#1a1a1d"; ctx.lineWidth = 1.5 * dpr; ctx.strokeRect(X(hv.i * m.cell), Y(hv.j * m.cell), s - gap, s - gap);
  ctx.font = `${11 * dpr}px Helvetica, Arial, sans-serif`; ctx.textBaseline = "middle";
  const tw = ctx.measureText(hv.text).width + 10 * dpr, th = 20 * dpr, edge = (view.rulers ? RULER : 0) * dpr + 3 * dpr;
  const lx = Math.min(cv.width - tw - 3 * dpr, Math.max(edge, hv.q[0] + 12 * dpr)), ly = Math.min(cv.height - th - 3 * dpr, Math.max(edge, hv.q[1] + 12 * dpr));
  ctx.fillStyle = "rgba(26,26,29,0.88)"; ctx.fillRect(lx, ly, tw, th); ctx.fillStyle = "#ffffff"; ctx.fillText(hv.text, lx + 5 * dpr, ly + th / 2);
  ctx.restore();
}
/** The square under the pointer, in the Density view. */
function densityHover(e) {
  const job = st.job; if (!job || !view.map) return;
  const q = canvasPoint(e), d = toDesign(q), { m, at } = densityOf(job.prepared), i = Math.floor(d[0] / m.cell), j = Math.floor(d[1] / m.cell), v = at.get(`${i},${j}`);
  const was = view.dHover;
  view.dHover = v ? { i, j, q, text: `${v.toFixed(1)} layers of thread${v >= m.high ? ": too dense" : v >= m.warn ? ": dense" : ""}` } : null;
  if (was || view.dHover) draw();
}
function renderDensityLegend() {
  const show = st.view === "density" && !!st.job;
  $("dLegend").hidden = !show;
  if (!show) return;
  const { m } = densityOf(st.job.prepared), max = Math.max(0, ...m.cells.map((c) => c.layers));
  const items = [["1 to 3 layers", 0], [`3 to ${m.warn}`, 1], [`${m.warn} to ${m.high}: dense, check on the fabric`, 2], [`${m.high} and over: too dense`, 3]];
  $("dLegend").innerHTML = items.map(([t, b]) => `<span role="listitem"><i style="background:${DENSITY_COLOURS[b]}"></i>${esc(t)}</span>`).join("") + `<span role="listitem" class="small">Most in one 2 mm square: ${max.toFixed(1)}</span>`;
}
/** A dot at every needle point, up to the timeline's point. */
function drawNeedles(p, upto, X, Y, k, dpr) {
  const r = Math.max(0.9 * dpr, Math.min(2 * dpr, 1.5 * k)); // about 0.15 mm, kept visible
  ctx.save(); ctx.beginPath();
  for (let i = 0; i < upto; i++) { const [x, y, c] = p.stitches[i]; if (c !== STITCH) continue; const sx = X(x), sy = Y(y); ctx.moveTo(sx + r, sy); ctx.arc(sx, sy, r, 0, Math.PI * 2); }
  ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = Math.max(0.6, 0.7 * dpr); ctx.strokeStyle = "rgba(26,26,29,0.9)"; ctx.stroke();
  ctx.restore();
}
/* ───────────── Sewing order: numbers where each object starts, the design's first and last stitch ───────────── */
function drawOrder(p, X, Y, dpr) {
  const labels = st.file?.kind === "art" ? orderLabels(p.meta?.objects, st.order) : blockLabels(p.stitches);
  ctx.save();
  ctx.font = `bold ${10 * dpr}px Helvetica, Arial, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  // the first and last needle points of the whole design: a flag with its word, the dot on the point (under the
  // numbers, so the first object's number stays readable where the design starts)
  const ends = designEnds(p.stitches);
  if (ends) for (const [q, word, colour, up] of [[ends.first, "First stitch", "#1f9d55", true], [ends.last, "Last stitch", "#d0312d", false]]) {
    const x = X(q[0]), y = Y(q[1]), w = ctx.measureText(word).width + 10 * dpr, hgt = 16 * dpr, edge = (view.rulers ? RULER : 0) * dpr + 2 * dpr;
    // clear of a number on the same point, and inside the rulers
    const fy = Math.min(cv.height - hgt - 2 * dpr, Math.max(edge, up ? y - hgt - 14 * dpr : y + 14 * dpr));
    const fx = Math.min(cv.width - w - 2 * dpr, Math.max(edge, x - w / 2));
    ctx.strokeStyle = colour; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, fy + hgt <= y ? fy + hgt : fy); ctx.stroke();
    ctx.fillStyle = colour; ctx.fillRect(fx, fy, w, hgt);
    ctx.fillStyle = "#ffffff"; ctx.fillText(word, fx + w / 2, fy + hgt / 2 + 0.5 * dpr);
    ctx.beginPath(); ctx.arc(x, y, 4 * dpr, 0, Math.PI * 2); ctx.fillStyle = colour; ctx.fill(); ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  }
  for (const l of labels) {
    const x = X(l.at[0]), y = Y(l.at[1]), t = String(l.n), r = Math.max(8 * dpr, ctx.measureText(t).width / 2 + 4 * dpr);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = "#1a1a1d"; ctx.fill();
    ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillText(t, x, y + 0.5 * dpr);
  }
  ctx.restore();
}
function toggleOrder() { view.order = !view.order; store.set("order", view.order); renderViewAids(); draw(); }
function toggleNeedles() { view.needles = !view.needles; store.set("needles", view.needles); renderViewAids(); draw(); }

/* ───────────── Real thread: each stitch as a twisted thread lit from the top left ─────────────
   Three passes per colour: a soft shadow on the fabric, the thread's body, and a highlight along its lit side. The
   ends stop a little short of the needle points, where the thread dives into the fabric, so stitches read one by one. */
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mixTo = (c, to, t) => { const a = rgb(c); return `rgb(${a.map((v, i) => Math.round(v + (to[i] - v) * t)).join(",")})`; };
function drawThread(segs, colour, w) {
  const lum = (() => { const [r, g, b] = rgb(colour); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; })();
  // dark threads get a stronger highlight, light ones a stronger shadow edge
  const passes = [
    { width: w * 1.08, colour: `rgba(0,0,0,${0.28 + 0.12 * lum})`, off: [w * 0.12, w * 0.16], inset: 0.22 },
    { width: w * 0.86, colour: mixTo(colour, [0, 0, 0], 0.12), off: [0, 0], inset: 0.3 },
    { width: w * 0.5, colour: hex(colour), off: [-w * 0.05, -w * 0.07], inset: 0.34 },
    { width: Math.max(0.6, w * 0.2), colour: mixTo(colour, [255, 255, 255], 0.38 + 0.25 * (1 - lum)), off: [-w * 0.16, -w * 0.2], inset: 0.42 },
  ];
  ctx.lineCap = "round";
  for (const ps of passes) {
    ctx.lineWidth = ps.width; ctx.strokeStyle = ps.colour; ctx.beginPath();
    for (let i = 0; i < segs.length; i += 4) {
      const ax = segs[i], ay = segs[i + 1], bx = segs[i + 2], by = segs[i + 3], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (len < 0.5) continue;
      const cut = Math.min(w * ps.inset, len * 0.25) / len;
      // the highlight sits on the side of the thread facing the light (top left)
      let nx = -dy / len, ny = dx / len;
      if (nx + ny > 0) { nx = -nx; ny = -ny; }
      const o = ps.off[0] === 0 ? [0, 0] : ps.colour.startsWith("rgba") ? ps.off : [nx * Math.abs(ps.off[1]), ny * Math.abs(ps.off[1])];
      ctx.moveTo(ax + dx * cut + o[0], ay + dy * cut + o[1]);
      ctx.lineTo(bx - dx * cut + o[0], by - dy * cut + o[1]);
    }
    ctx.stroke();
  }
}
/** The garment: its colour and a faint plain weave, so thread sits on cloth, not paper. */
const weaves = new Map();
function drawFabric(colour, dpr) {
  ctx.fillStyle = colour; ctx.fillRect(0, 0, cv.width, cv.height);
  const key = `${colour}|${dpr}`;
  if (!weaves.has(key)) {
    const t = document.createElement("canvas"), n = Math.max(4, Math.round(4 * dpr));
    t.width = t.height = n;
    const g = t.getContext("2d"), c = parseInt(colour.slice(1), 16), dark = (0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255)) / 255 < 0.35;
    g.fillStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
    g.fillRect(0, 0, n / 2, n / 2); g.fillRect(n / 2, n / 2, n / 2, n / 2);
    weaves.set(key, ctx.createPattern(t, "repeat"));
  }
  ctx.fillStyle = weaves.get(key); ctx.fillRect(0, 0, cv.width, cv.height);
}
const FABRICS = [["#f4f1ea", "Natural"], ["#ffffff", "White"], ["#1c1c1e", "Black"], ["#1f2a44", "Navy"], ["#8e9296", "Heather grey"], ["#b41943", "Red"], ["#c8b48e", "Khaki"], ["#2f5d3a", "Forest"]];
$("fabrics").innerHTML = FABRICS.map(([c, n]) => `<button type="button" data-c="${c}" title="${n}" aria-label="${n} fabric" aria-pressed="false"><i style="background:${c}"></i></button>`).join("");
function renderFabric() { for (const b of $("fabrics").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.c === st.fabric)); }
$("fabrics").addEventListener("click", (e) => { const b = e.target.closest("button[data-c]"); if (!b) return; st.fabric = b.dataset.c; store.set("fabric", st.fabric); renderFabric(); draw(); });

/* ───────────── Rendering the steps ───────────── */
function refresh() {
  const before = st.job?.prepared?.stitches.length;
  st.job = deriveJob();
  if (st.job?.prepared?.stitches.length !== before) { stopPlay(); st.upto = null; }
  const has = !!st.job;
  $("drop").hidden = has;
  renderDensityLegend(); renderFile(); renderMachine(); renderPreflight(); renderFix(); renderFiles(); renderRating(); renderSteps(); renderTimeline(); renderObjects(); renderTools();
  $("projSave").disabled = !st.file;
  draw();
  autosaveSoon();
}

function renderFile() {
  const f = st.file;
  $("fileCard").hidden = !f;
  $("artOpts").hidden = f?.kind !== "art";
  if (!f) { $("sum1").textContent = ""; return; }
  $("fileName").textContent = f.name;
  if (f.kind === "art") {
    const n = st.art.counts;
    $("fileKind").textContent = `SVG art: ${[n.fill && `${n.fill} fill${n.fill > 1 ? "s" : ""}`, n.satin && `${n.satin} satin`, n.run && `${n.run} run${n.run > 1 ? "s" : ""}`].filter(Boolean).join(", ")} · drawn ${st.art.widthMm.toFixed(0)} × ${st.art.heightMm.toFixed(0)} mm`;
  } else $("fileKind").textContent = `Stitch file, ${f.format.toUpperCase()} · checked as it is; to change its size, resize the art and stitch it again`;
  const s = st.job?.rep.stats;
  $("sum1").textContent = s ? `${f.name} · ${s.widthMm} × ${s.heightMm} mm` : f.name;
}

function renderMachine() {
  const m = st.machine;
  $("sum2").textContent = `${m.brand} ${m.model.split(" (")[0]}${st.cap ? " · cap" : ""}`;
  for (const b of $("goods").querySelectorAll("button")) b.setAttribute("aria-pressed", String((b.dataset.g === "cap") === st.cap));
  const caps = (m.hoops ?? []).some((h) => h.cap);
  $("goods").querySelector("[data-g=cap]").disabled = !caps;
  const rep = st.job?.rep;
  const fmt = formatFor(m);
  const rows = [
    ["File", fmt ? `${fmt}${/bernina/i.test(m.brand) && fmt === "EXP" ? " + INF colours" : ""}` : "none this table writes", !fmt],
    ["Needles", m.needles ?? "not known"],
    ["Speed", `${rep?.spm ?? m.maxSpm ?? "?"} stitches a minute${st.cap ? " (cap)" : ""}`],
    ["Hoop", rep ? (rep.hoop ? `${rep.hoop.name} (${rep.hoop.wMm} × ${rep.hoop.hMm} mm)` : `none listed fits ${rep.stats.widthMm} × ${rep.stats.heightMm} mm`) : (m.hoops ?? []).filter((h) => !!h.cap === st.cap).map((h) => h.name).slice(0, 4).join(", ") || "not known", rep && !rep.hoop],
    ["Run time", rep ? `about ${mmss(rep.stats.runSeconds)} each` : "–"],
    ["Trims", m.trim?.method === "none" ? "by hand (no trimmer)" : m.trim?.jumps ? `on ${m.trim.jumps} jumps` : m.trim?.method ?? "not known"],
  ];
  $("machFacts").innerHTML = rows.map(([k, v, bad]) => `<li${bad ? ' class="bad"' : ""}><span>${esc(k)}</span><span>${esc(v)}</span></li>`).join("");
}

const LEVEL = { high: ["Fix", ""], warn: ["Check", "warning"], info: ["Note", "note"] };
function renderPreflight() {
  const job = st.job;
  if (!job) { $("pfList").innerHTML = `<p class="small">Load a design first.</p>`; $("sum3").textContent = ""; return; }
  const items = [];
  if (job.error) items.push({ id: "export", level: "high", text: job.error });
  for (const f of job.pf.faults) items.push(f);
  // the machine's own checks, less those the pre-flight already says (stitch lengths, hoop, DST colours)
  const said = new Set(items.map((f) => f.id));
  if (said.has("no-colours")) said.add("dst-colours");
  for (const c of job.rep.checks) if (!said.has(c.id) && !/^(short|long)/.test(c.id)) items.push(c);
  items.sort((x, y) => "hwi".indexOf(x.level[0]) - "hwi".indexOf(y.level[0]));
  const v = job.pf.verdict;
  const head = `<div class="ck ${v === "ready" ? "ok" : ""}"><b>${esc(v === "ready" ? "Ready to sew" : v === "needs edits" ? "Needs edits" : "Re-digitize")}</b><p>${esc(st.machine.brand)} ${esc(st.machine.model.split(" (")[0])}${st.cap ? ", cap" : ""} · ${esc(job.files[0]?.name ?? "no file")} · safe to scale to ${job.pf.facts.safeScale?.widthMm?.join("–") ?? "?"} mm wide</p></div>`;
  $("pfList").innerHTML = head + items.map((f) => {
    const [lab, cls] = LEVEL[f.level] ?? LEVEL.info;
    const show = f.at?.length ? `<button type="button" class="ckshow" data-mark="${esc(f.id)}" aria-pressed="${st.marks.has(f.id)}">Show</button>` : "";
    return `<div class="ck ${cls}"><div class="ckhead"><b>${lab}</b>${show}</div><p>${esc(f.text)}</p></div>`;
  }).join("");
  const n = items.filter((f) => f.level !== "info").length;
  $("sum3").textContent = `${v === "ready" ? "Ready" : v === "needs edits" ? "Needs edits" : "Re-digitize"}${n ? ` · ${n} to look at` : ""}`;
}
$("pfList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mark]");
  if (!b) return;
  const id = b.dataset.mark;
  if (st.marks.has(id)) st.marks.delete(id); else st.marks.add(id);
  b.setAttribute("aria-pressed", String(st.marks.has(id)));
  draw();
  if (phone()) $("square").scrollIntoView({ block: "nearest" });
});

/* ───────────── Fix: a stitch file's faults fixed on its stitches (engine/fixes.js), each one undone by Undo ───────────── */
let fxNote = "";
function renderFix() {
  const on = st.file?.kind === "stitch" && !!st.pattern;
  $("fixBox").hidden = !on;
  if (!on) return;
  const faults = new Map((st.job?.pf.faults ?? []).map((f) => [f.id, f])), n = (id) => faults.get(id)?.count;
  $("fxShort").textContent = `Merge short stitches${n("short-stitches") ? ` (${n("short-stitches")})` : ""}`;
  $("fxLocks").textContent = `Add missing locks${n("no-locks") ? ` (${n("no-locks")})` : ""}`;
  $("fxShort").disabled = !faults.has("short-stitches");
  $("fxLocks").disabled = !faults.has("no-locks");
  // PES and PEC can't store a closing trim (the pre-flight only notes it): nothing to add for them
  const end = faults.get("no-final-trim");
  $("fxTrim").disabled = !end || end.level === "info";
  $("fxTrim").title = end?.level === "info" ? "PES can't store a trim at the very end; the machine's own end-of-design cut applies" : "Cut the thread after the last stitch";
  const last = st.fixHist[st.fixHist.length - 1];
  $("fxUndo").disabled = !last;
  $("fxUndo").textContent = last ? `Undo: ${last.what}` : "Undo fix";
  const threads = st.pattern.threadsForBlocks(), blocks = st.pattern.colorBlocks();
  st.fxBlock = Math.max(0, Math.min(st.fxBlock, threads.length - 1));
  $("fxBlock").innerHTML = threads.map((t, k) => `<option value="${k}">${k + 1}. ${hex(t.color)}${t.description && t.description !== "Filler" ? ` · ${esc(t.description)}` : ""} · ${(blocks[k] ?? []).filter((s) => s[2] === STITCH).length.toLocaleString("en-US")} stitches</option>`).join("");
  $("fxBlock").value = String(st.fxBlock);
  if (document.activeElement !== $("fxColor")) $("fxColor").value = hex(threads[st.fxBlock]?.color ?? 0);
  $("fxEarlier").disabled = st.fxBlock === 0;
  $("fxLater").disabled = st.fxBlock >= threads.length - 1;
  $("fxDelete").disabled = threads.length < 2;
  $("fxNote").textContent = fxNote;
}
/** Run a fix on the loaded stitches: the old ones kept to undo, the file written and checked again (refresh). */
function applyFix(what, f, said) {
  if (!st.pattern || st.file?.kind !== "stitch") return;
  let r;
  try { r = f(st.pattern); } catch (e) { fxNote = `${what}: ${e.message ?? e}`; return renderFix(); }
  if (!r) return renderFix();
  const p = r.pattern ?? r;
  if (r.count === 0) { fxNote = `${what}: nothing to change.`; return renderFix(); }
  st.fixHist.push({ pattern: st.pattern, what, block: st.fxBlock });
  if (st.fixHist.length > 100) st.fixHist.shift();
  st.pattern = p; st.marks.clear(); st.downloaded = false;
  fxNote = `${said ? said(r) : what}. Checked again.`;
  refresh();
}
function undoFix() {
  const h = st.fixHist.pop(); if (!h) return;
  st.pattern = h.pattern; st.fxBlock = h.block ?? st.fxBlock; st.marks.clear();
  fxNote = `Undid: ${h.what}.`;
  refresh();
}
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
$("fxShort").addEventListener("click", () => applyFix("Merge short stitches", (p) => mergeShort(p, st.machine.minStitchMm ?? 0.4), (r) => `Merged short stitches: ${plural(r.count, "needle point")} dropped (under ${st.machine.minStitchMm ?? 0.4} mm)`));
$("fxTrim").addEventListener("click", () => applyFix("Add the final trim", addFinalTrim, () => "Added the final trim"));
$("fxLocks").addEventListener("click", () => applyFix("Add missing locks", (p) => addLocks(p), (r) => `Added ${plural(r.count, "lock")}`));
$("fxRotate").addEventListener("click", () => applyFix("Rotate 90°", (p) => rotate90(p), () => "Turned 90° clockwise"));
$("fxMirror").addEventListener("click", () => applyFix("Mirror", mirror, () => "Mirrored left to right"));
$("fxUndo").addEventListener("click", undoFix);
$("fxBlock").addEventListener("change", () => { st.fxBlock = Number($("fxBlock").value) || 0; renderFix(); });
$("fxEarlier").addEventListener("click", () => { const k = st.fxBlock; applyFix(`Move block ${k + 1} earlier`, (p) => moveBlock(p, k, -1), () => { st.fxBlock = k - 1; return `Block ${k + 1} now sewn ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"}`; }); });
$("fxLater").addEventListener("click", () => { const k = st.fxBlock; applyFix(`Move block ${k + 1} later`, (p) => moveBlock(p, k, 1), () => { st.fxBlock = k + 1; return `Block ${k + 1} now sewn ${k + 2}${k + 2 === 2 ? "nd" : k + 2 === 3 ? "rd" : "th"}`; }); });
$("fxDelete").addEventListener("click", () => { const k = st.fxBlock; applyFix(`Delete block ${k + 1}`, (p) => deleteBlock(p, k), () => `Deleted colour block ${k + 1}`); });
// a colour picked is one fix when the picker closes (change), not one per drag of the picker (input)
$("fxColor").addEventListener("change", () => { const k = st.fxBlock, c = parseInt($("fxColor").value.slice(1), 16); applyFix(`Recolour block ${k + 1}`, (p) => recolourBlock(p, k, c), () => `Block ${k + 1} is now ${hex(c)}`); });

function renderFiles() {
  const job = st.job, ok = !!job?.files?.length;
  $("dlFiles").disabled = !ok;
  $("dlSheet").disabled = !job;
  $("dlSvg").disabled = !job;
  const main = job?.files?.filter((f) => f.bytes) ?? [];
  $("dlFiles").textContent = main.length > 1 ? `Download ${main.map((f) => f.name.split(".").pop().toUpperCase()).join(" + ")}` : main.length ? `Download ${main[0].name}` : "Download machine file";
  $("sum4").textContent = st.downloaded ? "Downloaded" : job ? (job.files[0]?.name ?? "") : "";
}

function renderRating() {
  const job = st.job, s = job?.rep.stats;
  $("sizeBadge").hidden = !s;
  if (!s) { $("mrDe").textContent = st.file ? "Could not read the design" : "No design yet"; $("mrChk").textContent = ""; for (const id of ["sSize", "sSt", "sCol", "sCut", "sRun"]) $(id).textContent = "–"; $("colours").innerHTML = ""; return; }
  const other = st.units === "mm" ? ["in", (v) => (v / 25.4).toFixed(2)] : ["mm", (v) => v];
  const dp = st.units === "in" ? 2 : undefined;
  $("sizeBadge").textContent = `${inUnits(s.widthMm * 10, dp)} × ${inUnits(s.heightMm * 10, dp)} ${st.units} · ${other[1](s.widthMm)} × ${other[1](s.heightMm)} ${other[0]}`;
  const v = job.pf.verdict;
  $("mrChk").textContent = v === "ready" ? "Ready" : v === "needs edits" ? "Edits" : "Redo";
  $("mrChk").className = `mrchk ${v === "ready" ? "ok" : v === "needs edits" ? "warn" : "bad"}`;
  $("mrDe").textContent = `${s.counts.stitches.toLocaleString("en-US")} stitches · ${s.colours.length} colour${s.colours.length > 1 ? "s" : ""} · ${mmss(s.runSeconds)}`;
  $("sSize").textContent = `${s.widthMm} × ${s.heightMm}`;
  $("sSt").textContent = s.counts.stitches.toLocaleString("en-US");
  $("sCol").textContent = String(s.colours.length);
  $("sCut").textContent = String(s.counts.trims);
  $("sRun").textContent = mmss(s.runSeconds);
  $("colours").innerHTML = s.colours.map((c, i) => `<li><span>${i + 1}</span><i style="background:${hex(c.thread.color)}"></i><span>${hex(c.thread.color)}${c.thread.description && c.thread.description !== "Filler" ? ` · ${esc(c.thread.description)}` : ""}</span><span>${c.stitches.toLocaleString("en-US")} st · ${c.threadM.toFixed(1)} m</span></li>`).join("");
}
$("dRate").addEventListener("click", () => {
  const open = !$("rating").classList.contains("open");
  $("rating").classList.toggle("open", open);
  $("dRate").setAttribute("aria-expanded", String(open));
});

/* ───────────── Editing the art: objects, their stitches, turn and mirror ───────────── */
/** Height over width of the art as turned. */
const aspect = () => (st.turn % 180 ? st.art.widthMm / st.art.heightMm : st.art.heightMm / st.art.widthMm);
/** The art's objects as they will be sewn now, in the design's coordinates (for the outline and for picking). */
let objCache = null;
function editObjects() {
  const key = JSON.stringify([st.widthMm, st.turn, st.mirror, st.edits, st.order, st.copies, st.added]);
  if (objCache?.key !== key) objCache = { key, list: artObjects(st.art, { widthMm: st.widthMm, spacing: st.spacing, turn: st.turn, mirror: st.mirror, edits: { ...st.edits, ...Object.fromEntries(Object.entries(st.edits).map(([i, e]) => [i, { ...e, hidden: false }])) }, order: st.order, copies: st.copies, added: st.added }) };
  return objCache.list;
}
let editTimer = 0;
/** An edit changes the stitches: plan again shortly (typing and dragging settle first). */
function edited(now = false) {
  renderObjects(); draw();
  clearTimeout(editTimer);
  editTimer = setTimeout(compileNow, now ? 0 : 350);
}
const KIND = { fill: "Fill", contour: "Contour", ripple: "Ripple", meander: "Meander", satinBorder: "Satin border", outline: "Outline", estitch: "E-stitch", satin: "Satin", run: "Run", manual: "Manual" };
/** A copy is named after the object it was copied from. */
const objName = (o, i) => {
  const n = o.copyOf != null && st.order.includes(o.copyOf) ? st.order.indexOf(o.copyOf) : i;
  return `${KIND[kindOf(o, st.edits[o.index])]}${o.name ? ` · ${o.name}` : ` ${n + 1}`}${o.copyOf != null && !o.copyName ? " copy" : ""}`;
};
/** The art's objects and the copies made of them. */
const artList = () => (st.art ? withCopies({ objects: withAdded(st.art, st.added) }, st.copies) : []);
/** A number for a new object: past every art, copied and drawn one. */
const newId = () => Math.max(-1, ...artList().map((o) => o.index), ...st.added.map((a) => a.id), ...st.copies.map((c) => c.id)) + 1;
const locked = (i) => !!st.edits[i]?.locked;
const colourOf = (o) => (Number.isFinite(st.edits[o.index]?.color) ? st.edits[o.index].color : o.color);
function renderObjects() {
  $("paneSide").parentElement.classList.toggle("noside", !st.art);
  renderClip();
  if (!st.art) { $("objs").innerHTML = ""; $("objEdit").hidden = true; $("oeTitle").textContent = ""; return; }
  const shown = st.order.filter((i) => !st.edits[i]?.hidden).length;
  $("layerCount").textContent = `${shown} of ${st.order.length} sewn`;
  const byIndex = new Map(artList().map((o) => [o.index, o]));
  $("objs").innerHTML = st.order.map((i, n) => {
    const o = byIndex.get(i), e = st.edits[i] ?? {};
    return `<li data-i="${i}" aria-selected="${st.sel === i}" class="${e.hidden ? "off" : ""}"><input type="checkbox" data-act="show" ${e.hidden ? "" : "checked"} aria-label="Sew this object"><i style="background:${hex(colourOf(o))}"></i><span>${n + 1}. ${esc(objName(o, n))}</span><button type="button" class="lock" data-act="lock" aria-pressed="${!!e.locked}" aria-label="${e.locked ? "Unlock" : "Lock"} this object" title="${e.locked ? "Locked: tap to unlock" : "Lock: it can't be picked on the design or moved"}">${e.locked ? LOCK_ICON : UNLOCK_ICON}</button><button type="button" data-act="up" ${n ? "" : "disabled"} aria-label="Sew earlier">↑</button><button type="button" data-act="down" ${n < st.order.length - 1 ? "" : "disabled"} aria-label="Sew later">↓</button></li>`;
  }).join("");
  $("mirror").setAttribute("aria-pressed", String(st.mirror));
  renderTransform();
  renderPath();
  renderDesign();
  renderEditor();
}
function settingsOf(o) {
  const e = st.edits[o.index] ?? {}, kind = kindOf(o, e);
  const d = { ...EDIT_DEFAULTS[kind] };
  // the fabric's settings, and the Fill rows choice, under the object's own
  Object.assign(d, designDefaults(kind, { fabric: st.fabricType, spacing: st.spacing }));
  if (kind === "fill" && st.spacing != null) d.spacing = st.spacing / 10;
  // a stroke's satin width, as drawn at the size set
  if ((kind === "satin" || kind === "satinBorder") && o.type === "satin") { const now = editObjects().find((x) => x.index === o.index); if (now) d.width = Math.round(now.width) / 10; }
  return { kind, s: { ...d, ...(e.settings ?? {}) } };
}
/** The style note is for one picked object: it goes when another is picked, unless picking it was what the note is about. */
let noteFor = null, keepNote = false;
function renderEditor() {
  if (noteFor !== st.sel) { if (!keepNote) styleNote = ""; keepNote = false; noteFor = st.sel; }
  const o = artList().find((x) => x.index === st.sel);
  $("objEdit").hidden = !o;
  $("oeEmpty").hidden = !!o;
  if (!o) { $("oeTitle").textContent = ""; return; }
  const { kind, s } = settingsOf(o);
  $("oeTitle").textContent = `${st.order.indexOf(o.index) + 1}. ${objName(o, st.order.indexOf(o.index))}`;
  // every style this shape can take, then the ones still to come (disabled)
  $("oeKind").innerHTML = kindsFor(o).map((k) => `<option value="${k}" ${k === kind ? "selected" : ""}>${KINDS[k]}</option>`).join("")
    + `<optgroup label="Coming">${Object.values(KINDS_LATER).map((n) => `<option disabled>${n}</option>`).join("")}</optgroup>`;
  const c = colourOf(o), t = PEC[nearest(c, PEC)];
  $("oeColor").value = hex(c);
  $("oeThread").textContent = t ? `Nearest Brother: ${t[2]} ${t[1]}` : "";
  // the basic settings, and the advanced ones when asked for or when changed (marked with a dot)
  const adv = store.get("advanced", false), set = st.edits[o.index]?.settings ?? {};
  // a shape's E-stitch always points inward: the side is for lines only
  const fields = (FIELDS[kind] ?? []).filter((f) => !(f.key === "side" && o.type === "fill"));
  const hiddenAdv = fields.filter((f) => f.adv && !adv && set[f.key] === undefined).length;
  $("oeAdv").checked = adv;
  $("oeAdvNote").textContent = hiddenAdv ? `${hiddenAdv} more` : "";
  $("oeFields").innerHTML = fields.filter((f) => !f.adv || adv || set[f.key] !== undefined).map((f) => {
    const dot = set[f.key] !== undefined && set[f.key] !== f.def ? '<i class="chg" title="Changed from the default"></i>' : "";
    if (f.check) return `<div class="field"><label class="chk"><input type="checkbox" data-set="${f.key}" ${s[f.key] ? "checked" : ""}> ${esc(f.label)}${dot}</label></div>`;
    if (f.choices) return `<div class="field"><label class="lab" for="oe_${f.key}">${esc(f.label)}${dot}</label><select id="oe_${f.key}" data-set="${f.key}">${f.choices.map((v) => `<option ${v === s[f.key] ? "selected" : ""}>${v}</option>`).join("")}</select></div>`;
    return `<div class="field"><label class="lab" for="oe_${f.key}">${esc(f.label)}${f.unit ? `, ${f.unit}` : ""}${dot}</label><input type="number" id="oe_${f.key}" data-set="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${s[f.key]}" inputmode="decimal"></div>`;
  }).join("") || '<p class="small pnote">Every point of the line is a needle point. Nothing to set.</p>';
  // how it is sewn: a cut or a stop after it, the way along a line, and where it starts and ends
  const e = st.edits[o.index] ?? {};
  $("oeTrim").checked = !!e.trimAfter; $("oeStop").checked = !!e.stopAfter; $("oeRev").checked = !!e.reverse;
  $("oeRevL").hidden = !LINE_KINDS.has(kind);
  const set2 = [e.start && "start", e.end && "end"].filter(Boolean);
  $("oeEndsText").textContent = set2.length ? `${set2.join(" and ").replace(/^./, (x) => x.toUpperCase())} set: drag the green and red points on its outline to move them.` : "Drag the green (start) and red (end) points on its outline to choose where it starts and ends.";
  $("oeEndsReset").hidden = !set2.length;
  $("oePasteStyle").disabled = !styleClip;
  $("oePasteStyle").title = styleClip ? `Sew it as ${KINDS[styleClip.kind]}, with the settings copied` : "Copy a style first";
  $("oeStyleNote").textContent = styleNote;
  renderSwatch(o, kind, s);
}
/* ───────────── Test swatches: the picked object in a grid, one setting stepped ───────────── */
/** The numeric settings of a style (the ones a swatch can step). */
const steppable = (kind) => (FIELDS[kind] ?? []).filter((f) => !f.check && !f.choices);
let swFor = null, swNote = "";
function renderSwatch(o, kind, s) {
  const fields = steppable(kind);
  $("oeSwatch").hidden = !fields.length;
  if (!fields.length) return;
  const keep = $("swKey").value;
  $("swKey").innerHTML = fields.map((f) => `<option value="${f.key}">${esc(f.label)}${f.unit ? `, ${f.unit}` : ""}</option>`).join("");
  $("swKey").value = fields.some((f) => f.key === keep) ? keep : fields[0].key;
  const f = fields.find((x) => x.key === $("swKey").value), at = `${o.index}|${kind}|${f.key}`;
  // a new object or setting: from its value now, four steps up (kept in range)
  if (swFor !== at) {
    swFor = at; swNote = "";
    const v = Number(s[f.key]), up = Math.min(f.max, v + 4 * f.step), from = up > v ? v : Math.max(f.min, v - 4 * f.step);
    $("swFrom").value = String(from); $("swTo").value = String(up > v ? up : v);
    for (const id of ["swFrom", "swTo"]) { $(id).min = f.min; $(id).max = f.max; $(id).step = f.step; }
  }
  $("swNote").textContent = swNote;
}
$("swKey").addEventListener("change", () => renderEditor());
/** Swatches: the rest of the design is not sewn; copies of the picked object, each with its value, in rows from where it is. */
function makeSwatches() {
  const o = objAt(st.sel); if (!o) return;
  const { kind } = settingsOf(o), f = steppable(kind).find((x) => x.key === $("swKey").value), bx = selBox();
  if (!f || !bx) return;
  const values = stepValues(parseFloat($("swFrom").value), parseFloat($("swTo").value), parseInt($("swSteps").value, 10), f);
  if (values.length < 2) { swNote = "Set two different values to step between."; return renderEditor(); }
  const offs = gridOffsets(bx[2] - bx[0], bx[3] - bx[1], values.length, 30); // 3 mm apart
  const base = JSON.parse(JSON.stringify(st.edits[st.sel] ?? {})), root = rootOf(st.sel);
  delete base.hidden; delete base.locked;
  const m0 = Array.isArray(base.m) && base.m.length === 6 ? base.m : IDENTITY, ids = [];
  for (const i of st.order) editOf(i).hidden = true;
  values.forEach((v, k) => {
    const id = newId();
    st.copies = [...st.copies, { id, of: root, name: swatchName(k, f, v) }];
    st.edits[id] = { ...base, m: compose(T(offs[k][0], offs[k][1]), m0).map((x) => Math.round(x * 1e6) / 1e6), settings: { ...(base.settings ?? {}), [f.key]: v } };
    ids.push(id);
  });
  st.order = [...st.order, ...ids];
  st.sel = ids[0];
  swFor = `${ids[0]}|${kind}|${f.key}`;
  swNote = `${values.length} swatches, ${f.label.toLowerCase()} ${values[0]} to ${values[values.length - 1]}${f.unit && f.unit !== "°" ? ` ${f.unit}` : f.unit}, numbered in Layers. The rest of the design is not sewn now: tick it in Layers, or Undo.`;
  view.zoom = 1; view.pan = [0, 0];
  edited(true);
}
$("swMake").addEventListener("click", makeSwatches);
/** Styles sewn along a line, which can be reversed. */
const LINE_KINDS = new Set(["satin", "run", "estitch", "manual", "outline", "satinBorder"]);
for (const [id, key] of [["oeTrim", "trimAfter"], ["oeStop", "stopAfter"], ["oeRev", "reverse"]])
  $(id).addEventListener("change", () => { if (st.sel == null) return; const ed = editOf(st.sel); if ($(id).checked) ed[key] = true; else delete ed[key]; edited(true); });
$("oeEndsReset").addEventListener("click", () => { if (st.sel == null) return; const ed = editOf(st.sel); delete ed.start; delete ed.end; edited(true); });
const editOf = (i) => (st.edits[i] ??= {});
$("objs").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-i]"); if (!li) return;
  const i = Number(li.dataset.i), act = e.target.closest("[data-act]")?.dataset.act, n = st.order.indexOf(i);
  if (act === "lock") { const ed = editOf(i); if (ed.locked) delete ed.locked; else ed.locked = true; commitHistory(); renderObjects(); return draw(); }
  if (act === "show") { editOf(i).hidden = !e.target.checked; return edited(true); }
  if (act === "up" || act === "down") {
    const m = act === "up" ? n - 1 : n + 1;
    [st.order[n], st.order[m]] = [st.order[m], st.order[n]];
    st.sel = i; return edited(true);
  }
  st.sel = st.sel === i ? null : i;
  renderObjects(); draw();
});
$("oeKind").addEventListener("change", () => {
  if (st.sel == null) return;
  const ed = editOf(st.sel); ed.kind = $("oeKind").value; delete ed.settings;
  edited(true);
});
$("oeAdv").addEventListener("change", () => { store.set("advanced", $("oeAdv").checked); renderEditor(); });
$("oeColor").addEventListener("input", () => { if (st.sel == null) return; editOf(st.sel).color = parseInt($("oeColor").value.slice(1), 16); renderObjects(); edited(); });
$("oeFields").addEventListener("change", (e) => {
  const f = e.target.closest("[data-set]"); if (!f || st.sel == null) return;
  const ed = editOf(st.sel), key = f.dataset.set;
  let v = f.type === "checkbox" ? f.checked : f.tagName === "SELECT" ? f.value : parseFloat(f.value);
  if (typeof v === "number") { if (!Number.isFinite(v)) return; v = Math.min(Number(f.max), Math.max(Number(f.min), v)); f.value = v; }
  ed.settings = { ...(ed.settings ?? {}), [key]: v };
  edited();
});
$("oeReset").addEventListener("click", () => { if (st.sel == null) return; delete st.edits[st.sel]; edited(true); });
const turnBy = (d) => { st.turn = (st.turn + d + 360) % 360; $("heightMm").value = Math.round(st.widthMm * aspect()); edited(true); };
$("turnL").addEventListener("click", () => turnBy(-90));
$("turnR").addEventListener("click", () => turnBy(90));
$("mirror").addEventListener("click", () => { st.mirror = !st.mirror; edited(true); });
/** A tap on the design picks the object under it: the last sewn on top. */
cv.addEventListener("click", (e) => {
  if (view.tool !== "select" || view.dragged || !st.art || !view.map || !st.job) return;
  const hit = pickAt(toDesign(canvasPoint(e)));
  st.sel = hit;
  if (hit != null) openPanel("pnStitch");
  renderObjects(); draw();
});

/* ───────────── Timeline: the sewing order, as ZigZag shows it ───────────── */
/** Where command i is in the run: stitches sewn, colour block, and the command itself. */
function timeAt(p, n) {
  let sewn = 0, block = 0, cuts = 0;
  for (let i = 0; i < n; i++) { const c = p.stitches[i][2]; if (c === STITCH) sewn++; else if (c === COLOR_CHANGE) block++; else if (c === TRIM) cuts++; }
  return { sewn, block, cuts, cmd: n ? p.stitches[n - 1][2] : null };
}
const CMD = { [STITCH]: "stitch", [JUMP]: "jump", [TRIM]: "cut", [STOP]: "stop: lay or trim the appliqué fabric", [COLOR_CHANGE]: "colour change" };
function renderTimeline() {
  const p = st.job?.prepared;
  $("timeline").hidden = !p;
  if (!p) return;
  const n = p.stitches.length, r = $("tlRange");
  r.max = String(n);
  const at = st.upto == null ? n : st.upto;
  r.value = String(at);
  const t = timeAt(p, at), total = st.job.rep.stats.counts.stitches, threads = p.threadsForBlocks();
  $("tlText").textContent = at >= n ? `All ${total.toLocaleString("en-US")} stitches · ${threads.length} colour${threads.length > 1 ? "s" : ""} · drag to follow the sewing order`
    : `Stitch ${t.sewn.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} · colour ${t.block + 1} (${hex(threads[t.block]?.color ?? 0)}) · ${t.cuts} cut${t.cuts === 1 ? "" : "s"} so far${t.cmd != null && t.cmd !== STITCH ? ` · ${CMD[t.cmd] ?? "command"}` : ""}`;
}
let playing = 0;
function stopPlay() { cancelAnimationFrame(playing); playing = 0; $("tlPlay").textContent = "▶"; $("tlPlay").setAttribute("aria-label", "Play the sewing order"); $("tPlay").setAttribute("aria-pressed", "false"); }
$("tlRange").addEventListener("input", () => { stopPlay(); const v = Number($("tlRange").value); st.upto = v >= Number($("tlRange").max) ? null : v; renderTimeline(); draw(); });
$("tlPlay").addEventListener("click", () => {
  const p = st.job?.prepared; if (!p) return;
  if (playing) return stopPlay();
  const n = p.stitches.length;
  if (st.upto == null || st.upto >= n) st.upto = 0;
  $("tlPlay").textContent = "❚❚"; $("tlPlay").setAttribute("aria-label", "Pause"); $("tPlay").setAttribute("aria-pressed", "true");
  const per = Math.max(1, Math.round(n / 600)); // about 10 s for the whole design
  const step = () => {
    st.upto = Math.min(n, st.upto + per);
    if (st.upto >= n) { st.upto = null; stopPlay(); }
    renderTimeline(); draw();
    if (playing) playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step);
});

/* ───────────── Transform: move, resize and turn the picked object; undo and redo ───────────── */
const selObjs = () => (st.sel == null || !st.art ? [] : editObjects().filter((o) => o.index === st.sel));
/** The picked object's box in the design's 0.1 mm (satins to their edges). */
function selBox() { return boxOfObjs(selObjs()); }
/** The box of engine objects in 0.1 mm (satins to their edges), or null. */
function boxOfObjs(objs) {
  if (!objs.length) return null;
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const o of objs) {
    const pad = o.type === "satin" ? Math.abs(o.width ?? 0) / 2 : 0;
    for (const q of o.shape ? o.shape.flat() : o.center ?? o.path) {
      a = Math.min(a, q[0] - pad); b = Math.min(b, q[1] - pad); c = Math.max(c, q[0] + pad); d = Math.max(d, q[1] + pad);
    }
  }
  return a === Infinity ? null : [a, b, c, d];
}
const toScreen = (p) => { const { cx, cy, k } = view.map; return [cv.width / 2 + (p[0] - cx) * k + view.pan[0], cv.height / 2 + (p[1] - cy) * k + view.pan[1]]; };
const toDesign = (q) => { const { cx, cy, k } = view.map; return [cx + (q[0] - cv.width / 2 - view.pan[0]) / k, cy + (q[1] - cv.height / 2 - view.pan[1]) / k]; };
/** Handles in canvas pixels: corners and sides of the box, and the turn handle above it. */
function handles() {
  const bx = view.map && !locked(st.sel) && selBox(); if (!bx) return [];
  const [a, b, c, d] = bx, mx = (a + c) / 2, my = (b + d) / 2;
  const pts = { nw: [a, b], n: [mx, b], ne: [c, b], e: [c, my], se: [c, d], s: [mx, d], sw: [a, d], w: [a, my] };
  const out = Object.entries(pts).map(([id, p]) => { const [x, y] = toScreen(p); return { id, x, y, p }; });
  const n = out.find((h) => h.id === "n");
  out.push({ id: "rot", x: n.x, y: n.y - 24 * view.map.dpr, p: null });
  return out;
}
const OPPOSITE = { nw: "se", n: "s", ne: "sw", e: "w", se: "nw", s: "n", sw: "ne", w: "e" };
const T = (x, y) => [1, 0, 0, 1, x, y];
/** The matrix about a point: T(p) M T(-p). */
const about = (p, m) => compose(T(p[0], p[1]), compose(m, T(-p[0], -p[1])));
const matrixOf = (i) => st.edits[i]?.m ?? IDENTITY;
/** Change the picked object by D (after what it has). */
function transformSel(D, m0 = matrixOf(st.sel)) { editOf(st.sel).m = compose(D, m0).map((v) => Math.round(v * 1e6) / 1e6); }

function renderTransform() {
  const bx = selBox();
  $("tfFields").hidden = !bx; $("tfEmpty").hidden = !!bx;
  if (!bx) { $("tfTitle").textContent = ""; return; }
  for (const el of $("tfFields").querySelectorAll("input, button")) el.disabled = locked(st.sel);
  const m = matrixOf(st.sel), f = (v) => inUnits(v);
  $("tfTitle").textContent = `${f(bx[2] - bx[0])} × ${f(bx[3] - bx[1])} ${st.units}`;
  for (const [id, v] of [["tfX", f(bx[0])], ["tfY", f(bx[1])], ["tfW", f(bx[2] - bx[0])], ["tfH", f(bx[3] - bx[1])], ["tfA", Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI)]])
    if (document.activeElement !== $(id)) $(id).value = v;
}
$("tfFields").addEventListener("change", (e) => {
  const bx = selBox(); if (!bx || !e.target.id?.startsWith("tf")) return;
  const v = parseFloat(e.target.value);
  if (e.target.id === "tfKeep") return;
  if (!Number.isFinite(v)) return renderTransform();
  const w = bx[2] - bx[0], h = bx[3] - bx[1], c = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], keep = $("tfKeep").checked;
  const id = e.target.id;
  const t = fromUnits(v); // in 0.1 mm
  if (id === "tfX") transformSel(T(t - bx[0], 0));
  if (id === "tfY") transformSel(T(0, t - bx[1]));
  if ((id === "tfW" || id === "tfH") && v > 0) {
    const sx = id === "tfW" ? t / w : keep ? t / h : 1, sy = id === "tfH" ? t / h : keep ? t / w : 1;
    transformSel(about([bx[0], bx[1]], [sx, 0, 0, sy, 0, 0]));
  }
  if (id === "tfA") {
    const m = matrixOf(st.sel), now = Math.atan2(m[1], m[0]), t = (v * Math.PI) / 180 - now;
    transformSel(about(c, [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]));
  }
  edited(true);
});
$("tfReset").addEventListener("click", () => { if (st.sel == null) return; delete editOf(st.sel).m; edited(true); });

/** Undo and redo: every change that plans the stitches again is one step. */
const hist = { undo: [], redo: [], last: null };
const snap = () => JSON.stringify({ edits: st.edits, order: st.order, copies: st.copies, added: st.added, turn: st.turn, mirror: st.mirror, widthMm: st.widthMm, spacing: st.spacing, fabricType: st.fabricType, bridge: st.bridge, overlaps: st.overlaps });
function commitHistory() {
  if (!st.art) return;
  const now = snap();
  if (hist.last != null && now !== hist.last) { hist.undo.push(hist.last); if (hist.undo.length > 200) hist.undo.shift(); hist.redo = []; }
  hist.last = now;
  renderUndo();
}
function restore(json) {
  Object.assign(st, JSON.parse(json));
  hist.last = json;
  $("widthMm").value = Math.round(st.widthMm); $("heightMm").value = Math.round(st.widthMm * aspect()); renderFabricType();
  if (st.sel != null && !st.order.includes(st.sel)) st.sel = null;
  renderObjects(); renderUndo(); compileNow();
}
function undo() { if (!hist.undo.length) return; hist.redo.push(hist.last); restore(hist.undo.pop()); }
function redo() { if (!hist.redo.length) return; hist.undo.push(hist.last); restore(hist.redo.pop()); }
function renderUndo() { $("tUndo").disabled = !hist.undo.length; $("tRedo").disabled = !hist.redo.length; }
$("tUndo").addEventListener("click", undo);
$("tRedo").addEventListener("click", redo);

/* ───────────── Measure, grid, rulers and units ───────────── */
const UNITS = { mm: { per: 1, dp: 1, step: 0.1 }, cm: { per: 10, dp: 2, step: 0.01 }, in: { per: 25.4, dp: 3, step: 0.005 } };
const unit = () => UNITS[st.units] ?? UNITS.mm;
/** A length in 0.1 mm as a number in the units chosen. */
const inUnits = (t, dp = unit().dp) => Math.round((t / 10 / unit().per) * 10 ** dp) / 10 ** dp;
/** A number typed in the units chosen, in 0.1 mm. */
const fromUnits = (v) => v * unit().per * 10;
function renderUnits() {
  $("units").value = st.units;
  for (const s of document.querySelectorAll("[data-unit]")) s.textContent = st.units;
  for (const id of ["tfX", "tfY", "tfW", "tfH"]) $(id).step = String(unit().step);
}
$("units").addEventListener("change", () => {
  st.units = UNITS[$("units").value] ? $("units").value : "mm";
  store.set("units", st.units);
  renderUnits(); renderTransform(); renderRating(); renderMeasure(); draw();
});

/** Ruler and grid steps in 0.1 mm: the finest marks at least 6 px apart, labelled marks at least 54 px apart. */
function rulerSteps(k, dpr) {
  const per = unit().per * 10;
  const nice = st.units === "in" ? [1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 5, 10, 20, 50, 100]
    : [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  const px = (u) => u * per * k;
  const minor = nice.find((u) => px(u) >= 6 * dpr) ?? nice[nice.length - 1];
  const label = nice.find((u) => u >= minor && px(u) >= 54 * dpr && Math.abs(u / minor - Math.round(u / minor)) < 1e-6) ?? nice[nice.length - 1];
  return { minor: minor * per, label: label * per, every: Math.max(1, Math.round(label / minor)) };
}
const tickText = (t) => String(Math.round((t / 10 / unit().per) * 1000) / 1000);
/** The grid: fine lines at the ruler's marks, stronger at its labels, from the design's 0, 0. */
function drawGrid(dpr) {
  const { minor, every } = rulerSteps(view.map.k, dpr);
  const [x0, y0] = toDesign([0, 0]), [x1, y1] = toDesign([cv.width, cv.height]);
  ctx.save(); ctx.lineWidth = 1;
  for (const strong of [false, true]) {
    ctx.strokeStyle = strong ? "rgba(26,111,214,0.32)" : "rgba(26,111,214,0.13)"; ctx.beginPath();
    for (let i = Math.ceil(x0 / minor); i * minor <= x1; i++) if ((i % every === 0) === strong) { const x = Math.round(toScreen([i * minor, 0])[0]) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); }
    for (let i = Math.ceil(y0 / minor); i * minor <= y1; i++) if ((i % every === 0) === strong) { const y = Math.round(toScreen([0, i * minor])[1]) + 0.5; ctx.moveTo(0, y); ctx.lineTo(cv.width, y); }
    ctx.stroke();
  }
  ctx.restore();
}
const RULER = 18;
/** Rulers along the top and left, in the units chosen, from the design's 0, 0; the picked object's extent shaded. */
function drawRulers(dpr) {
  const css = getComputedStyle(document.documentElement), v = (n, d) => css.getPropertyValue(n).trim() || d;
  const R = RULER * dpr, { minor, every } = rulerSteps(view.map.k, dpr), fg = v("--fg", "#222");
  ctx.save();
  ctx.fillStyle = v("--surface", "#fff"); ctx.fillRect(0, 0, cv.width, R); ctx.fillRect(0, 0, R, cv.height);
  const bx = selBox();
  if (bx) {
    const [a, b] = toScreen([bx[0], bx[1]]), [c, d] = toScreen([bx[2], bx[3]]);
    ctx.fillStyle = "rgba(26,111,214,0.2)"; ctx.fillRect(a, 0, c - a, R); ctx.fillRect(0, b, R, d - b);
  }
  ctx.strokeStyle = fg; ctx.fillStyle = fg; ctx.lineWidth = 1; ctx.font = `${9 * dpr}px Helvetica, Arial, sans-serif`; ctx.textBaseline = "top";
  const [x0, y0] = toDesign([R, R]), [x1, y1] = toDesign([cv.width, cv.height]), half = every % 2 === 0 ? every / 2 : 0;
  const len = (i) => (i % every === 0 ? R : half && i % half === 0 ? R * 0.45 : R * 0.25);
  ctx.beginPath();
  for (let i = Math.ceil(x0 / minor); i * minor <= x1; i++) {
    const x = Math.round(toScreen([i * minor, 0])[0]) + 0.5;
    ctx.moveTo(x, R - len(i)); ctx.lineTo(x, R);
    if (i % every === 0) ctx.fillText(tickText(i * minor), x + 2 * dpr, 2 * dpr);
  }
  for (let i = Math.ceil(y0 / minor); i * minor <= y1; i++) {
    const y = Math.round(toScreen([0, i * minor])[1]) + 0.5;
    ctx.moveTo(R - len(i), y); ctx.lineTo(R, y);
    if (i % every === 0) { ctx.save(); ctx.translate(2 * dpr, y - 2 * dpr); ctx.rotate(-Math.PI / 2); ctx.fillText(tickText(i * minor), 0, 0); ctx.restore(); }
  }
  ctx.stroke();
  // the measure's ends on the rulers
  const m = view.measure;
  if (m) {
    ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1.5 * dpr; ctx.beginPath();
    for (const q of [m.a, m.b]) { const [x, y] = toScreen(q); ctx.moveTo(x, 0); ctx.lineTo(x, R); ctx.moveTo(0, y); ctx.lineTo(R, y); }
    ctx.stroke();
  }
  ctx.strokeStyle = v("--line", "#999"); ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(0, R - 0.5); ctx.lineTo(cv.width, R - 0.5); ctx.moveTo(R - 0.5, 0); ctx.lineTo(R - 0.5, cv.height); ctx.stroke();
  // the corner: the units
  ctx.fillStyle = v("--surface", "#fff"); ctx.fillRect(0, 0, R - 0.5, R - 0.5);
  ctx.fillStyle = v("--muted", "#666"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(st.units, R / 2, R / 2);
  ctx.restore();
}
function renderViewAids() { $("tOrder").setAttribute("aria-pressed", String(view.order)); $("tNeedles").setAttribute("aria-pressed", String(view.needles)); $("tGrid").setAttribute("aria-pressed", String(view.grid)); $("tRulers").setAttribute("aria-pressed", String(view.rulers)); $("tSmart").setAttribute("aria-pressed", String(view.smart)); }
function toggleGrid() { view.grid = !view.grid; store.set("grid", view.grid); renderViewAids(); draw(); }
function toggleRulers() { view.rulers = !view.rulers; store.set("rulers", view.rulers); renderViewAids(); draw(); }
$("tGrid").addEventListener("click", toggleGrid);
$("tNeedles").addEventListener("click", toggleNeedles);
$("tOrder").addEventListener("click", toggleOrder);
$("tRulers").addEventListener("click", toggleRulers);

/** Points a measure's ends snap to: every needle point and every outline point, in 0.1 mm. */
let snapCache = null;
function snapPoints() {
  if (snapCache?.job === st.job) return snapCache.pts;
  const pts = [];
  for (const [x, y, c] of st.job?.prepared?.stitches ?? []) if (c === STITCH) pts.push([x, y]);
  if (st.art) for (const o of editObjects()) if (!st.edits[o.index]?.hidden) for (const q of o.type === "fill" ? o.shape.flat() : o.center ?? o.path ?? []) pts.push(q);
  snapCache = { job: st.job, pts };
  return pts;
}
/** The point nearest p within 8 px, or p itself. */
function snapTo(p) {
  let best = null, bd = (8 * view.map.dpr) / view.map.k;
  for (const q of snapPoints()) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d <= bd) { bd = d; best = q; } }
  return best ? { p: [best[0], best[1]], snapped: true } : { p, snapped: false };
}
function measureStart(e) {
  const s = snapTo(toDesign(canvasPoint(e)));
  view.measure = { a: s.p, b: s.p, snapA: s.snapped, snapB: s.snapped };
  drag = { mode: "measure", x: e.clientX, y: e.clientY, moved: false };
  view.dragged = false;
  cv.setPointerCapture(e.pointerId);
  renderMeasure(); draw();
}
/** Drag the far end; Shift keeps the line to 45° steps. */
function measureMove(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
  drag.moved = true;
  const m = view.measure, s = snapTo(toDesign(canvasPoint(e)));
  let b = s.p, snapped = s.snapped;
  if (e.shiftKey) {
    const dx = b[0] - m.a[0], dy = b[1] - m.a[1], t = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), r = Math.hypot(dx, dy) * Math.cos(Math.atan2(dy, dx) - t);
    b = [m.a[0] + r * Math.cos(t), m.a[1] + r * Math.sin(t)]; snapped = false;
  }
  m.b = b; m.snapB = snapped;
  renderMeasure(); draw();
}
function measureEnd() {
  const moved = drag.moved; drag = null;
  if (!moved) view.measure = null; // a tap clears the reading
  view.dragged = moved; setTimeout(() => { view.dragged = false; }, 0);
  renderMeasure(); draw();
}
/** Distance, angle (counter-clockwise from the right, as on paper), width and height, in the units chosen. */
function measureReading(m) {
  const dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], ang = Math.round(((Math.atan2(-dy, dx) * 180) / Math.PI) * 10) / 10;
  return { d: inUnits(Math.hypot(dx, dy)), ang: Object.is(ang, -0) ? 0 : ang, w: inUnits(Math.abs(dx)), h: inUnits(Math.abs(dy)) };
}
function renderMeasure() {
  const m = view.measure, r = m && measureReading(m);
  $("measureText").textContent = r ? `Measured ${r.d} ${st.units} at ${r.ang}°, ${r.w} wide and ${r.h} high` : "";
}
function drawMeasure(dpr) {
  const m = view.measure; if (!m) return;
  const A = toScreen(m.a), B = toScreen(m.b), r = measureReading(m);
  ctx.save();
  // width and height, dashed
  ctx.setLineDash([3 * dpr, 3 * dpr]); ctx.strokeStyle = "rgba(26,111,214,0.75)"; ctx.lineWidth = 1 * dpr;
  ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.setLineDash([]);
  for (const [c, w] of [["#ffffff", 3.5], ["#1a6fd6", 1.5]]) { ctx.strokeStyle = c; ctx.lineWidth = w * dpr; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }
  // ends: filled where they snapped to a point
  for (const [P, snapped] of [[A, m.snapA], [B, m.snapB]]) {
    ctx.beginPath(); ctx.arc(P[0], P[1], 4 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = snapped ? "#1a6fd6" : "#ffffff"; ctx.fill(); ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
  }
  if (A[0] !== B[0] || A[1] !== B[1]) {
    const text = `${r.d} ${st.units} · ${r.ang}° · W ${r.w} · H ${r.h}`;
    ctx.font = `${11 * dpr}px Helvetica, Arial, sans-serif`;
    const tw = ctx.measureText(text).width + 10 * dpr, th = 20 * dpr, edge = (view.rulers ? RULER : 0) * dpr + 3 * dpr;
    const lx = Math.min(cv.width - tw - 3 * dpr, Math.max(edge, B[0] + 10 * dpr)), ly = Math.min(cv.height - th - 3 * dpr, Math.max(edge, B[1] + 10 * dpr));
    ctx.fillStyle = "rgba(26,26,29,0.88)"; ctx.fillRect(lx, ly, tw, th);
    ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle"; ctx.fillText(text, lx + 5 * dpr, ly + th / 2);
  }
  ctx.restore();
}

/* ───────────── Smart guides: snap to the other objects and the design's centre while moving or resizing ───────────── */
/** The others' boxes (sewn ones only) and the design's centre, to snap object i to. */
function guideTargetsFor(i) {
  const by = new Map();
  for (const o of editObjects()) if (o.index !== i && !st.edits[o.index]?.hidden) (by.get(o.index) ?? by.set(o.index, []).get(o.index)).push(o);
  const boxes = [...by.values()].map(boxOfObjs).filter(Boolean);
  const sb = st.job?.prepared?.sewnBounds();
  return guideTargets(boxes, sb ? [(sb[0] + sb[2]) / 2, (sb[1] + sb[3]) / 2] : null);
}
/** How near counts as a snap: 6 screen pixels, in 0.1 mm. */
const guideReach = () => (6 * view.map.dpr) / view.map.k;
const snapping = (e) => view.smart && !e.altKey && !!drag?.targets;
function toggleSmart() { view.smart = !view.smart; store.set("smart", view.smart); renderViewAids(); }
$("tSmart").addEventListener("click", toggleSmart);
/** The lines snapped to, in magenta, across both objects (the design's centre across the view). */
function drawGuides(dpr) {
  if (!view.guides.length) return;
  ctx.save(); ctx.strokeStyle = "#e0119d"; ctx.lineWidth = 1 * dpr; ctx.beginPath();
  const lim = (v, max) => (Number.isFinite(v) ? v : v < 0 ? 0 : max);
  for (const g of view.guides) {
    if (g.x != null) { const x = toScreen([g.x, 0])[0], y0 = Number.isFinite(g.from) ? toScreen([0, g.from])[1] : 0, y1 = Number.isFinite(g.to) ? toScreen([0, g.to])[1] : cv.height; ctx.moveTo(x, lim(y0, cv.height)); ctx.lineTo(x, lim(y1, cv.height)); }
    else { const y = toScreen([0, g.y])[1], x0 = Number.isFinite(g.from) ? toScreen([g.from, 0])[0] : 0, x1 = Number.isFinite(g.to) ? toScreen([g.to, 0])[0] : cv.width; ctx.moveTo(lim(x0, cv.width), y); ctx.lineTo(lim(x1, cv.width), y); }
  }
  ctx.stroke(); ctx.restore();
}

/* ───────────── Direct selection (A): drag single points of the picked object's outline; Lasso (Q): pick by drawing round ───────────── */
/** The topmost (last sewn) object under a design point, or null. */
function pickAt(p) {
  const near = (8 * view.map.dpr) / view.map.k;
  let hit = null;
  for (const o of editObjects()) {
    if (st.edits[o.index]?.hidden || locked(o.index)) continue;
    const lines = o.shape ? [] : [o.center ?? o.path];
    const reach = Math.max(near, (o.width ?? 0) / 2);
    if ((o.shape && inside(o.shape, p)) || lines.some((l) => l.some((q, i) => i && segDist(p, l[i - 1], q) <= reach))) hit = o.index;
  }
  return hit;
}
/** The picked object's outline points: {key, p (design), x, y (canvas)}; a closed line's repeated last point left out. */
let pointCache = null;
function selPoints() {
  if (st.sel == null || !st.art || !view.map) return [];
  const o = artList().find((x) => x.index === st.sel); if (!o || locked(st.sel)) return [];
  const key = JSON.stringify([st.sel, st.widthMm, st.turn, st.mirror, st.edits[st.sel]?.m, st.edits[st.sel]?.points]);
  if (pointCache?.key !== key) {
    const M = placement(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror, edits: st.edits }, st.sel), pts = [];
    linesOf(movePoints(o, st.edits[st.sel]?.points)).forEach((line, r) => {
      const n = line.length - 1, closed = n > 1 && line[0][0] === line[n][0] && line[0][1] === line[n][1];
      line.forEach((q, j) => { if (!(closed && j === n)) pts.push({ key: `${r}.${j}`, p: apply(M, q) }); });
    });
    pointCache = { key, M, pts };
  }
  return pointCache.pts.map((t) => { const [x, y] = toScreen(t.p); return { ...t, x, y }; });
}
const pointNear = (q) => { let best = null, bd = 7 * view.map.dpr; for (const t of selPoints()) { const d = Math.hypot(t.x - q[0], t.y - q[1]); if (d <= bd) { bd = d; best = t; } } return best; };
function directStart(e) {
  const q = canvasPoint(e), t = pointNear(q);
  if (!t) {
    // not on a point: pick the object under the pointer (or let go)
    st.sel = pickAt(toDesign(q));
    if (st.sel != null) openPanel("pnStitch");
    renderObjects(); draw();
    return;
  }
  selPoints(); // the cache holds the placement for this object
  const inv = invert(pointCache.M); if (!inv) return;
  drag = { mode: "point", key: t.key, inv, x: e.clientX, y: e.clientY, moved: false };
  view.active = t.key; view.dragged = false;
  cv.setPointerCapture(e.pointerId);
  draw();
}
function pointMove(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 2) return;
  drag.moved = true;
  const a = apply(drag.inv, toDesign(canvasPoint(e))), ed = editOf(st.sel);
  ed.points = { ...(ed.points ?? {}), [drag.key]: [Math.round(a[0] * 1000) / 1000, Math.round(a[1] * 1000) / 1000] };
  renderTransform(); draw();
}
function pointEnd() {
  const moved = drag.moved; drag = null; view.active = null;
  view.dragged = moved; setTimeout(() => { view.dragged = false; }, 0);
  if (moved) edited(true); else draw();
}
function directHover(e) {
  cv.style.cursor = st.sel != null && pointNear(canvasPoint(e)) ? "move" : "";
}
function lassoStart(e) {
  drag = { mode: "lasso", loop: [toDesign(canvasPoint(e))], x: e.clientX, y: e.clientY, moved: false };
  view.lasso = drag.loop; view.dragged = false;
  cv.setPointerCapture(e.pointerId);
}
function lassoMove(e) {
  const p = toDesign(canvasPoint(e)), last = drag.loop[drag.loop.length - 1];
  if (Math.hypot(p[0] - last[0], p[1] - last[1]) * view.map.k < 3 * view.map.dpr) return;
  drag.moved = true; drag.loop.push(p); draw();
}
/** The topmost object wholly inside the loop; if none, the topmost whose box centre is inside it. */
function lassoPick(loop) {
  if (loop.length < 3) return null;
  const by = new Map();
  for (const o of editObjects()) if (!st.edits[o.index]?.hidden && !locked(o.index)) (by.get(o.index) ?? by.set(o.index, []).get(o.index)).push(o);
  let whole = null, centre = null;
  for (const [i, objs] of by) {
    const pts = objs.flatMap((o) => (o.shape ? o.shape.flat() : o.center ?? o.path ?? []));
    if (pts.length && pts.every((q) => inside([loop], q))) whole = i;
    const b = boxOfObjs(objs);
    if (b && inside([loop], [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])) centre = i;
  }
  return whole ?? centre;
}
function lassoEnd() {
  const loop = drag.loop, moved = drag.moved; drag = null; view.lasso = null;
  view.dragged = moved; setTimeout(() => { view.dragged = false; }, 0);
  const hit = moved ? lassoPick(loop) : null;
  st.sel = hit;
  if (hit != null) { openPanel("pnStitch"); setTool("select"); }
  renderObjects(); draw();
}
/** The picked object's points (Direct selection) and the lasso's loop. */
function drawDirect(dpr) {
  ctx.save();
  if (view.tool === "direct" && st.sel != null) {
    const s = 3.5 * dpr;
    ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "#1a6fd6";
    for (const t of selPoints()) {
      ctx.fillStyle = t.key === view.active ? "#1a6fd6" : "#ffffff";
      ctx.fillRect(t.x - s, t.y - s, 2 * s, 2 * s); ctx.strokeRect(t.x - s, t.y - s, 2 * s, 2 * s);
    }
  }
  if (view.lasso?.length > 1) {
    ctx.setLineDash([4 * dpr, 3 * dpr]); ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = "#1a6fd6"; ctx.fillStyle = "rgba(26,111,214,0.08)";
    ctx.beginPath(); view.lasso.forEach((p, i) => { const [x, y] = toScreen(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

/* ───────────── Copy and paste style, the eyedropper (E), select same style ───────────── */
/** The style copied (kind and settings) and a line for the panel about the last copy, paste or search. */
let styleClip = null, styleNote = "";
const objAt = (i) => (i == null ? null : artList().find((x) => x.index === i) ?? null);
const nameOf = (i) => { const o = objAt(i), n = st.order.indexOf(i); return o ? `${n + 1}. ${objName(o, n)}` : ""; };
function copyStyle() {
  const o = objAt(st.sel); if (!o) return;
  styleClip = styleOf(o, st.edits[o.index]);
  styleNote = `Copied: ${KINDS[styleClip.kind]}${Object.keys(styleClip.settings).length ? ", with its settings" : ""}.`;
  renderEditor();
}
/** Give object i a style (and a thread colour, if given); false, with a note, when it can't be sewn that way. */
function giveStyle(i, style, color) {
  const o = objAt(i); if (!o || !style) return false;
  const e = withStyle(o, st.edits[i] ?? {}, style);
  if (!e) { styleNote = `${nameOf(i)} can't be sewn as ${KINDS[style.kind]}.`; renderEditor(); return false; }
  if (Number.isFinite(color)) e.color = color;
  st.edits[i] = e;
  return true;
}
function pasteStyle() {
  if (st.sel == null || !styleClip) return;
  if (giveStyle(st.sel, styleClip)) { styleNote = `Pasted: ${KINDS[styleClip.kind]}.`; edited(true); }
}
/** Pick the next object in sewing order (round to the top) sewn the same way as the picked one. */
function selectSame() {
  const o = objAt(st.sel); if (!o) return;
  const like = st.order.filter((i) => !st.edits[i]?.hidden && objAt(i) && sameStyle(o, st.edits[o.index], objAt(i), st.edits[i]));
  if (like.length < 2) { styleNote = "No other object is sewn this way."; return renderEditor(); }
  const next = like[(like.indexOf(o.index) + 1) % like.length];
  st.sel = next; keepNote = true;
  styleNote = `${like.indexOf(next) + 1} of ${like.length} sewn this way.`;
  renderObjects(); draw();
}
$("oeCopyStyle").addEventListener("click", copyStyle);
$("oePasteStyle").addEventListener("click", pasteStyle);
$("oeSame").addEventListener("click", selectSame);
/** The eyedropper: a click takes that object's thread and style for the picked one; Alt-click gives the picked one's to it. */
function eyedropStart(e) {
  const q = canvasPoint(e), hit = pickAt(toDesign(q));
  view.hint = null;
  if (hit == null) { view.hint = { tool: "eyedrop", at: q, text: st.sel == null ? "Pick an object, then click the one to take from" : "Click an object to take its thread and style" }; return draw(); }
  if (st.sel == null || hit === st.sel) {
    st.sel = hit; openPanel("pnStitch");
    view.hint = { tool: "eyedrop", at: q, text: "Now click the object to take from (Alt: to give to)" };
    renderObjects(); return draw();
  }
  const [from, to] = e.altKey ? [st.sel, hit] : [hit, st.sel], src = objAt(from);
  if (!giveStyle(to, styleOf(src, st.edits[from]), colourOf(src))) { view.hint = { tool: "eyedrop", at: q, text: styleNote }; return draw(); }
  styleNote = `${nameOf(to)} now sewn like ${nameOf(from)}.`;
  view.hint = { tool: "eyedrop", at: q, text: e.altKey ? "Given" : "Taken" };
  edited(true);
}

/* ───────────── Start and end points: green and red markers on the picked object's outline ───────────── */
/** The nearest point to p on lines (design 0.1 mm). */
function nearestOn(lines, p) {
  let best = null;
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0, q = [a[0] + t * dx, a[1] + t * dy], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!best || d < best.d) best = { q, d };
  }
  return best?.q ?? p;
}
/** Object i's outline as it is sewn now (design 0.1 mm): its fill's rings, closed, or its lines. */
const outlineOf = (i) => editObjects().filter((o) => o.index === i).flatMap((o) => (o.shape ? o.shape.map((r) => [...r, r[0]]) : [o.center ?? o.path]));
/** Where the picked object starts and ends: the points set (on its outline), else where its stitches start and end now. */
function endMarkers() {
  const i = st.sel;
  if (i == null || !st.art || !view.map || locked(i) || st.edits[i]?.hidden || !(view.tool === "select" || view.tool === "direct")) return [];
  const e = st.edits[i] ?? {}, rec = (st.job?.prepared?.meta?.objects ?? []).filter((x) => x.index === i), lines = outlineOf(i);
  if (!lines.length) return [];
  const M = placement(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror, edits: st.edits }, i);
  const out = [];
  for (const [which, set, sewn] of [["start", e.start, rec[0]?.first], ["end", e.end, rec[rec.length - 1]?.last]]) {
    const p = Array.isArray(set) ? nearestOn(lines, apply(M, set)) : sewn;
    if (!p) continue;
    const [x, y] = toScreen(p);
    out.push({ which, p, x, y, set: Array.isArray(set) });
  }
  return out;
}
function endStart(e, m) {
  const inv = invert(placement(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror, edits: st.edits }, st.sel));
  if (!inv) return;
  drag = { mode: "endpt", which: m.which, inv, lines: outlineOf(st.sel), x: e.clientX, y: e.clientY, moved: false };
  view.dragged = false;
  cv.setPointerCapture(e.pointerId);
}
/** Drag a marker: it slides along the outline; the point is kept in the art's coordinates. */
function endMove(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 2) return;
  drag.moved = true;
  const q = nearestOn(drag.lines, toDesign(canvasPoint(e))), a = apply(drag.inv, q);
  editOf(st.sel)[drag.which] = [Math.round(a[0] * 1000) / 1000, Math.round(a[1] * 1000) / 1000];
  draw();
}
function endEnd() {
  const moved = drag.moved; drag = null;
  view.dragged = moved; setTimeout(() => { view.dragged = false; }, 0);
  if (moved) edited(true); else draw();
}
/** The markers: green where it starts, red where it ends (a ring round one set by hand). */
function drawEnds(dpr) {
  const ms = endMarkers(); if (!ms.length) return;
  ctx.save();
  const same = ms.length === 2 && Math.hypot(ms[0].x - ms[1].x, ms[0].y - ms[1].y) < 6 * dpr;
  for (const m of ms) {
    const r = 5.5 * dpr, off = same && m.which === "end" ? 7 * dpr : 0;
    ctx.beginPath(); ctx.arc(m.x + off, m.y, r, 0, Math.PI * 2);
    ctx.fillStyle = m.which === "start" ? "#1f9d55" : "#d0312d"; ctx.fill();
    ctx.lineWidth = 2 * dpr; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    if (m.set) { ctx.beginPath(); ctx.arc(m.x + off, m.y, r + 2.5 * dpr, 0, Math.PI * 2); ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "#2a2a2d"; ctx.stroke(); }
  }
  ctx.restore();
}
const markerAt = (q) => endMarkers().find((m) => Math.hypot(m.x - q[0], m.y - q[1]) <= 9 * view.map.dpr);

/* ───────────── Lock, duplicate, copy and paste, delete ───────────── */
const LOCK_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" fill="currentColor"/><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const UNLOCK_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5 7 V5 a3 3 0 0 1 5.8 -1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
/** What Copy took: the art object it is of, its edits, and how many times it has been pasted. */
let clip = null;
const offsetBy = (m, d) => compose(T(d, d), Array.isArray(m) && m.length === 6 ? m : IDENTITY).map((v) => Math.round(v * 1e6) / 1e6);
/** A new copy of art object `of` with these edits, moved by d (0.1 mm), sewn right after `after`; it is picked. */
function addCopy(of, edits, d, after) {
  const id = newId();
  st.copies = [...st.copies, { id, of }];
  const e = JSON.parse(JSON.stringify(edits ?? {}));
  delete e.locked; delete e.hidden;
  e.m = offsetBy(e.m, d);
  st.edits[id] = e;
  const at = st.order.indexOf(after);
  st.order = [...st.order]; st.order.splice(at < 0 ? st.order.length : at + 1, 0, id);
  st.sel = id;
  edited(true);
}
const rootOf = (i) => { const o = artList().find((x) => x.index === i); return o ? o.copyOf ?? o.index : null; };
/** Duplicate: a copy 1 mm down and right of the picked object. */
function duplicateSel() { if (st.sel == null || !st.art) return; addCopy(rootOf(st.sel), st.edits[st.sel], 10, st.sel); }
function copySel() { if (st.sel == null || !st.art) return; clip = { of: rootOf(st.sel), edits: JSON.parse(JSON.stringify(st.edits[st.sel] ?? {})), n: 0 }; renderClip(); }
/** Paste: each paste 2 mm further on from where it was copied. */
function paste() { if (!clip || !st.art || rootOf(clip.of) == null) return; clip.n++; addCopy(clip.of, clip.edits, 20 * clip.n, st.sel); }
/** Delete: a copy or a drawn shape is removed (with copies of it); the art's own objects are only not sewn (tick them in Layers to bring them back). */
function deleteSel() {
  if (st.sel == null || !st.art) return;
  removeObject(st.sel);
  edited(true);
}
/** Take object i out: a copy or a drawn object (and copies of it) is removed, one of the art's own is not sewn. */
function removeObject(i) {
  const o = artList().find((x) => x.index === i);
  if (o?.copyOf != null || o?.drawn) {
    const gone = new Set([i, ...(o.drawn ? st.copies.filter((c) => c.of === i).map((c) => c.id) : [])]);
    st.copies = st.copies.filter((c) => !gone.has(c.id));
    st.added = st.added.filter((a) => !gone.has(a.id));
    st.order = st.order.filter((x) => !gone.has(x));
    for (const g of gone) delete st.edits[g];
    if (gone.has(st.sel)) st.sel = null;
  } else editOf(i).hidden = true;
}
function renderClip() {
  const has = st.sel != null && !!st.art;
  $("lyDup").disabled = !has; $("lyCopy").disabled = !has; $("lyDel").disabled = !has; $("lyPaste").disabled = !clip || !st.art;
}
$("lyDup").addEventListener("click", duplicateSel);
$("lyCopy").addEventListener("click", copySel);
$("lyPaste").addEventListener("click", paste);
$("lyDel").addEventListener("click", deleteSel);

/* ───────────── Shapes (S): rectangle, ellipse, polygon, star and line, drawn by dragging ───────────── */
const SHAPE_NAMES = { rect: "Rectangle", ellipse: "Ellipse", polygon: "Polygon", star: "Star", line: "Line" };
const shape = { kind: "rect", radius: 0, sides: 6, points: 5, ...(store.get("shape", {}) ?? {}) };
if (!SHAPE_NAMES[shape.kind]) shape.kind = "rect";
/** The colour new shapes are drawn in: the one set, else the picked object's, else the art's first. */
const inkNow = () => st.ink ?? (st.sel != null ? colourOf(artList().find((o) => o.index === st.sel) ?? { index: -1, color: 0 }) : artList()[0]?.color ?? 0);
function renderShapeBar() {
  $("shapeBar").hidden = view.tool !== "shape";
  for (const b of $("shapeKind").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.k === shape.kind));
  $("sbRadius").hidden = shape.kind !== "rect"; $("sbSides").hidden = shape.kind !== "polygon"; $("sbPoints").hidden = shape.kind !== "star";
  $("shRadius").value = shape.radius; $("shSides").value = shape.sides; $("shPoints").value = shape.points;
  if (st.art) $("shInk").value = hex(inkNow());
}
$("shapeKind").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b) return; shape.kind = b.dataset.k; store.set("shape", shape); renderShapeBar(); });
for (const [id, key, min, max] of [["shRadius", "radius", 0, 100], ["shSides", "sides", 3, 32], ["shPoints", "points", 3, 32]])
  $(id).addEventListener("change", () => { const v = parseFloat($(id).value); if (Number.isFinite(v)) shape[key] = Math.min(max, Math.max(min, key === "radius" ? v : Math.round(v))); store.set("shape", shape); renderShapeBar(); });
$("shInk").addEventListener("input", () => { st.ink = parseInt($("shInk").value.slice(1), 16); });
/** A drawing point, snapped to the other objects' edges and centres and the design's centre (smart guides). */
function drawPoint(e) {
  let p = toDesign(canvasPoint(e));
  const guides = [];
  if (view.smart && !e.altKey && drag?.targets) {
    const gx = nearestGuide([p[0]], drag.targets.xs, guideReach()), gy = nearestGuide([p[1]], drag.targets.ys, guideReach());
    if (gx) { p = [gx.at, p[1]]; guides.push({ x: gx.at, from: Math.min(p[1], gx.target.from), to: Math.max(p[1], gx.target.to) }); }
    if (gy) { p = [p[0], gy.at]; guides.push({ y: gy.at, from: Math.min(p[0], gy.target.from), to: Math.max(p[0], gy.target.to) }); }
  }
  return { p, guides };
}
function shapeStart(e) {
  drag = { mode: "shape", targets: guideTargetsFor(null), x: e.clientX, y: e.clientY, moved: false };
  const { p, guides } = drawPoint(e);
  drag.a = p; view.guides = guides; view.draft = null; view.dragged = false;
  cv.setPointerCapture(e.pointerId);
  draw();
}
const shapeOpts = (e) => ({ square: e.shiftKey, centre: e.altKey, radius: shape.radius * 10, sides: shape.sides, points: shape.points });
function shapeMove(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
  drag.moved = true;
  // Alt draws from the centre, so it does not also turn the guides off here
  const { p, guides } = drawPoint({ clientX: e.clientX, clientY: e.clientY, altKey: false });
  drag.b = p; view.guides = guides;
  view.draft = { kind: shape.kind, pts: shapePoints(shape.kind, drag.a, p, shapeOpts(e)) };
  draw();
}
/** Let go: the shape, if it is at least 1 mm, becomes a new object in the art's coordinates, sewn last, and is picked. */
function shapeEnd() {
  const d = view.draft; drag = null; view.draft = null; view.guides = [];
  setTimeout(() => { view.dragged = false; }, 0); view.dragged = true;
  if (!d) return draw();
  const xs = d.pts.map((q) => q[0]), ys = d.pts.map((q) => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  if (d.kind === "line" ? Math.hypot(w, h) < 10 : w < 10 || h < 10) return draw();
  addDrawn(d.kind === "line" ? "run" : "fill", d.pts, SHAPE_NAMES[d.kind]);
}
/** A drawn outline (design 0.1 mm) as a new object in the art's coordinates: a fill or a run, sewn last, picked. */
function addDrawn(type, designPts, name) {
  const inv = invert(artMatrix(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror }));
  if (!inv) return draw();
  const pts = designPts.map((q) => apply(inv, q).map((v) => Math.round(v * 1000) / 1000));
  const id = newId();
  st.added = [...st.added, type === "run" ? { id, type: "run", path: pts, color: inkNow(), name } : { id, type: "fill", shape: [pts], color: inkNow(), name }];
  st.order = [...st.order, id];
  st.sel = id;
  edited(true);
}
/** The shape being drawn: its outline, dashed, over a light fill. */
function drawDraft(dpr) {
  const d = view.draft; if (!d) return;
  ctx.save();
  ctx.beginPath();
  d.pts.forEach((q, i) => { const [x, y] = toScreen(q); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  if (d.kind !== "line") { ctx.closePath(); ctx.fillStyle = hex(inkNow()) + "55"; ctx.fill(); }
  ctx.setLineDash([5 * dpr, 4 * dpr]); ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = "#1a6fd6"; ctx.stroke();
  ctx.restore();
}

/* ───────────── Pen (P): click for corners, drag for curves; click the first point to close (a fill), Enter or Esc to end a line (a run) ───────────── */
/** The path being drawn: its nodes ({p, in?, out?}, design 0.1 mm), and where the pointer is, for the next stretch. */
view.pen = null;
const penActive = () => !!view.pen?.nodes.length;
/** The first node, when the pointer is on it and the path can close there. */
function penOnFirst(q) {
  const n = view.pen?.nodes; if (!n || n.length < 2) return false;
  const [x, y] = toScreen(n[0].p);
  return Math.hypot(x - q[0], y - q[1]) <= 8 * view.map.dpr;
}
function penStart(e) {
  const q = canvasPoint(e);
  if (penOnFirst(q)) return penFinish(true);
  view.pen ??= { nodes: [], at: null };
  drag = { mode: "pen", targets: guideTargetsFor(null), x: e.clientX, y: e.clientY, moved: false };
  const { p, guides } = drawPoint(e);
  view.pen.nodes.push({ p }); view.guides = guides; view.dragged = false;
  cv.setPointerCapture(e.pointerId);
  draw();
}
/** Dragging from a new node pulls out its handles: out where the pointer is, in mirrored (a smooth point). */
function penDrag(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
  drag.moved = true;
  const node = view.pen.nodes[view.pen.nodes.length - 1], p = toDesign(canvasPoint(e));
  node.out = p; node.in = [2 * node.p[0] - p[0], 2 * node.p[1] - p[1]];
  draw();
}
function penUp() { drag = null; view.guides = []; setTimeout(() => { view.dragged = false; }, 0); view.dragged = true; draw(); }
function penHover(e) {
  if (!view.pen) return;
  const q = canvasPoint(e);
  view.pen.at = toDesign(q); view.pen.closing = penOnFirst(q);
  draw();
}
/** End the path: closed, a fill; open, a running stitch (two points at least). Too small, or too few points, it is dropped. */
function penFinish(closed) {
  const nodes = view.pen?.nodes ?? []; view.pen = null; view.guides = [];
  if (drag?.mode === "pen") drag = null;
  const pts = penPath(nodes, closed);
  if (closed && pts.length >= 3) addDrawn("fill", pts, "Pen shape");
  else if (!closed && nodes.length >= 2) addDrawn("run", penPath(nodes, false), "Pen line");
  else draw();
}
/** The path so far, the next stretch to the pointer, the nodes, and the last node's handles. */
function drawPen(dpr) {
  const pen = view.pen; if (!pen?.nodes.length) return;
  const nodes = pen.nodes, path = penPath(nodes), line = (pts) => { ctx.beginPath(); pts.forEach((q, i) => { const [x, y] = toScreen(q); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); };
  ctx.save();
  ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = hex(inkNow()); line(path); ctx.stroke();
  if (pen.at && !(drag?.mode === "pen")) {
    const next = penPath([nodes[nodes.length - 1], pen.closing ? nodes[0] : { p: pen.at }]);
    ctx.setLineDash([4 * dpr, 3 * dpr]); ctx.strokeStyle = "#1a6fd6"; line(next); ctx.stroke(); ctx.setLineDash([]);
  }
  const last = nodes[nodes.length - 1];
  if (last.out) {
    ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1 * dpr; line([last.in, last.p, last.out]); ctx.stroke();
    for (const h of [last.in, last.out]) { const [x, y] = toScreen(h); ctx.beginPath(); ctx.arc(x, y, 3 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#1a6fd6"; ctx.fill(); }
  }
  nodes.forEach((n, i) => {
    const [x, y] = toScreen(n.p), s = (i === 0 && pen.closing ? 5 : 3.5) * dpr;
    ctx.fillStyle = i === 0 && pen.closing ? "#1a6fd6" : "#ffffff"; ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1 * dpr;
    ctx.fillRect(x - s, y - s, 2 * s, 2 * s); ctx.strokeRect(x - s, y - s, 2 * s, 2 * s);
  });
  ctx.restore();
}

/* ───────────── Angle (/): drag a line across a fill; its rows follow the line on screen ───────────── */
/** A tatami fill (the only style with a row angle). */
const isTatami = (i) => { const o = i == null ? null : artList().find((x) => x.index === i); return !!o && kindOf(o, st.edits[i]) === "fill"; };
/** The fill the drag sets: the tatami fill under the pointer, else the picked one if it is a tatami fill. */
function angleStart(e) {
  const q = canvasPoint(e), p = toDesign(q), hit = pickAt(p);
  const i = isTatami(hit) ? hit : isTatami(st.sel) ? st.sel : null;
  view.hint = null;
  if (i == null) {
    // nothing to set: pick what was tapped, and say what the tool needs
    st.sel = hit;
    view.hint = { tool: "angle", at: q, text: hit == null ? "Drag across a fill to set its rows" : "Not a tatami fill: pick one, or set its style to Fill" };
    renderObjects(); draw();
    return;
  }
  if (st.sel !== i) { st.sel = i; openPanel("pnStitch"); renderObjects(); }
  drag = { mode: "angle", x: e.clientX, y: e.clientY, moved: false };
  view.angle = { i, a: p, b: p, value: null };
  view.dragged = false;
  cv.setPointerCapture(e.pointerId);
  draw();
}
/** Drag the far end; Shift keeps the line on screen to 15° steps. */
function angleMove(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
  drag.moved = true;
  const g = view.angle;
  let b = toDesign(canvasPoint(e));
  if (e.shiftKey) {
    const dx = b[0] - g.a[0], dy = b[1] - g.a[1], t = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12), r = Math.hypot(dx, dy);
    b = [g.a[0] + r * Math.cos(t), g.a[1] + r * Math.sin(t)];
  }
  g.b = b;
  g.value = rowAngleFor(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror, edits: st.edits }, g.i, b[0] - g.a[0], b[1] - g.a[1]);
  draw();
}
/** Let go: the fill's angle setting is the line's (a tap changes nothing). */
function angleEnd() {
  const g = view.angle, moved = drag.moved; drag = null; view.angle = null;
  view.dragged = moved; setTimeout(() => { view.dragged = false; }, 0);
  if (!moved || g?.value == null) return draw();
  const ed = editOf(g.i);
  ed.settings = { ...(ed.settings ?? {}), angle: g.value };
  edited(true);
}
/** The line being dragged, rows across the fill along it, and the angle it sets. */
function drawAngle(dpr) {
  const g = view.angle, h = view.hint;
  ctx.save();
  ctx.font = `${11 * dpr}px Helvetica, Arial, sans-serif`; ctx.textBaseline = "middle";
  const label = (text, at) => {
    const tw = ctx.measureText(text).width + 10 * dpr, th = 20 * dpr, edge = (view.rulers ? RULER : 0) * dpr + 3 * dpr;
    const lx = Math.min(cv.width - tw - 3 * dpr, Math.max(edge, at[0] + 10 * dpr)), ly = Math.min(cv.height - th - 3 * dpr, Math.max(edge, at[1] + 10 * dpr));
    ctx.fillStyle = "rgba(26,26,29,0.88)"; ctx.fillRect(lx, ly, tw, th);
    ctx.fillStyle = "#ffffff"; ctx.fillText(text, lx + 5 * dpr, ly + th / 2);
  };
  if (g && g.value != null) {
    const A = toScreen(g.a), B = toScreen(g.b), len = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
    // rows across the fill, along the line, clipped to its shape
    const objs = editObjects().filter((o) => o.index === g.i && o.shape);
    ctx.save(); ctx.beginPath();
    for (const o of objs) for (const r of o.shape) r.forEach((q, j) => { const [x, y] = toScreen(q); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.clip("evenodd");
    const span = Math.hypot(cv.width, cv.height), gap = 7 * dpr;
    ctx.beginPath();
    for (let t = -span; t <= span; t += gap) { const ox = A[0] - uy * t, oy = A[1] + ux * t; ctx.moveTo(ox - ux * span, oy - uy * span); ctx.lineTo(ox + ux * span, oy + uy * span); }
    for (const [c, w] of [["rgba(0,0,0,0.45)", 2.5], ["rgba(255,255,255,0.85)", 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w * dpr; ctx.stroke(); }
    ctx.restore();
    for (const [c, w] of [["#ffffff", 3.5], ["#1a6fd6", 1.5]]) { ctx.strokeStyle = c; ctx.lineWidth = w * dpr; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }
    for (const P of [A, B]) { ctx.beginPath(); ctx.arc(P[0], P[1], 4 * dpr, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#1a6fd6"; ctx.lineWidth = 1.5 * dpr; ctx.stroke(); }
    label(`Fill angle ${g.value}°`, B);
  } else if (h && view.tool === h.tool) label(h.text, h.at);
  ctx.restore();
}

/* ───────────── Path tools: unite, minus front, intersect, offset, simplify, clean up ───────────── */
/** Object i's outline as drawn now, in the design's 0.1 mm (its own move and moved points included). */
function designLines(i) {
  const o = artList().find((x) => x.index === i); if (!o) return null;
  const M = placement(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror, edits: st.edits }, i);
  return { o, lines: linesOf(movePoints(o, st.edits[i]?.points)).map((l) => l.map((q) => apply(M, q))) };
}
const isFill = (i) => artList().find((x) => x.index === i)?.type === "fill";
/** The fills the picked one can be combined with, in sewing order. */
const partners = () => st.order.filter((i) => i !== st.sel && !st.edits[i]?.hidden && isFill(i));
let pathNote = "";
function renderPath() {
  const o = st.sel != null ? artList().find((x) => x.index === st.sel) : null, fill = o?.type === "fill";
  $("ptFields").hidden = !o || o.type === "satin"; $("ptEmpty").hidden = !!o && o.type !== "satin";
  $("ptTitle").textContent = o ? (fill ? "Fill" : o.type === "run" ? "Line" : "Satin: no path tools") : "";
  $("ptWithF").hidden = $("ptBool").hidden = $("ptOffRow").hidden = !fill;
  $("ptNote").textContent = pathNote;
  $("ptClean").disabled = !st.art;
  if (!fill) return;
  const byIndex = new Map(artList().map((x) => [x.index, x])), keep = $("ptWith").value, list = partners();
  $("ptWith").innerHTML = list.map((i) => `<option value="${i}">${st.order.indexOf(i) + 1}. ${esc(objName(byIndex.get(i), st.order.indexOf(i)))}</option>`).join("");
  // the one it overlaps most likely: the nearest sewn after it whose box meets its own, else the first
  const box = selBox(), meets = (i) => { const b = boxOfObjs(editObjects().filter((x) => x.index === i)); return b && box && b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1]; };
  $("ptWith").value = list.includes(Number(keep)) ? keep : String(list.find(meets) ?? list[0] ?? "");
  for (const id of ["ptUnite", "ptMinus", "ptIntersect"]) $(id).disabled = !list.length;
}
/** A new fill (design 0.1 mm rings) in place of the objects `out`, sewn where `at` was, with `like`'s stitches and colour. */
function replaceWith(rings, out, at, like, name) {
  const inv = invert(artMatrix(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror }));
  if (!inv || !rings.length) return false;
  const id = newId(), src = artList().find((x) => x.index === like), e = JSON.parse(JSON.stringify(st.edits[like] ?? {}));
  for (const k of ["m", "points", "hidden", "locked"]) delete e[k];
  st.added = [...st.added, { id, type: "fill", shape: rings.map((r) => r.map((q) => apply(inv, q).map((v) => Math.round(v * 1000) / 1000))), color: colourOf(src), name }];
  st.edits[id] = e;
  st.order = [...st.order]; st.order.splice(Math.max(0, st.order.indexOf(at)), 0, id);
  for (const i of out) removeObject(i);
  st.sel = id;
  return true;
}
/** Unite, minus front or intersect the picked fill and the one chosen: the one sewn first is the back. */
function pathBool(op) {
  const a = st.sel, b = Number($("ptWith").value);
  if (a == null || !isFill(a) || !isFill(b)) return;
  const [back, front] = st.order.indexOf(a) < st.order.indexOf(b) ? [a, b] : [b, a];
  const A = designLines(back).lines, B = designLines(front).lines;
  // minus front takes the front away too, so it is done only where there is something to cut
  if (op === "minus" && !combine("intersect", A, B).length) { pathNote = "They do not overlap: nothing changed."; return renderPath(); }
  const rings = combine(op, A, B);
  const name = { unite: "United", minus: "Minus front", intersect: "Intersection" }[op];
  pathNote = rings.length ? "" : op === "intersect" ? "They do not overlap: nothing changed." : "Nothing would be left: nothing changed.";
  if (rings.length && replaceWith(rings, [a, b], back, op === "minus" ? back : a, name)) return edited(true);
  renderPath();
}
$("ptUnite").addEventListener("click", () => pathBool("unite"));
$("ptMinus").addEventListener("click", () => pathBool("minus"));
$("ptIntersect").addEventListener("click", () => pathBool("intersect"));
/** Offset: a new fill this far outside the picked one (less than 0: inside it), sewn just before it, so under it. */
$("ptDoOffset").addEventListener("click", () => {
  const i = st.sel, v = parseFloat($("ptOffset").value);
  if (i == null || !isFill(i) || !Number.isFinite(v) || !v) return;
  const rings = offsetShape(designLines(i).lines, fromUnits(v));
  pathNote = rings.length ? "" : "The shape is too narrow to go that far in.";
  if (!rings.length) return renderPath();
  const inv = invert(artMatrix(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror })), id = newId();
  st.added = [...st.added, { id, type: "fill", shape: rings.map((r) => r.map((q) => apply(inv, q).map((x) => Math.round(x * 1000) / 1000))), color: colourOf(artList().find((x) => x.index === i)), name: "Offset" }];
  st.order = [...st.order]; st.order.splice(st.order.indexOf(i), 0, id);
  st.sel = id;
  edited(true);
});
/** Simplify: points within 0.2 mm of the outline are dropped; the picked fill or line is replaced. */
$("ptSimplify").addEventListener("click", () => {
  const i = st.sel; if (i == null) return;
  const d = designLines(i); if (!d || d.o.type === "satin") return;
  const before = d.lines.reduce((n, l) => n + l.length, 0);
  if (d.o.type === "fill") {
    const rings = d.lines.map((r) => simplifyRing(r, 2)).filter(Boolean), after = rings.reduce((n, r) => n + r.length, 0);
    pathNote = after < before ? `${before} points to ${after}.` : "Nothing to simplify.";
    if (after < before && replaceWith(rings, [i], i, i, d.o.name || "Simplified")) return edited(true);
    return renderPath();
  }
  const line = simplifyLine(d.lines[0], 2);
  pathNote = line.length < before ? `${before} points to ${line.length}.` : "Nothing to simplify.";
  if (line.length >= before) return renderPath();
  const inv = invert(artMatrix(st.art, { widthMm: st.widthMm, turn: st.turn, mirror: st.mirror })), id = newId(), e = JSON.parse(JSON.stringify(st.edits[i] ?? {}));
  for (const k of ["m", "points", "hidden", "locked"]) delete e[k];
  st.added = [...st.added, { id, type: "run", path: line.map((q) => apply(inv, q).map((x) => Math.round(x * 1000) / 1000)), color: colourOf(d.o), name: d.o.name || "Simplified" }];
  st.edits[id] = e;
  st.order = [...st.order]; st.order.splice(st.order.indexOf(i), 0, id);
  removeObject(i); st.sel = id;
  edited(true);
});
/** Clean up: every sewn object smaller than 1 mm both ways is taken out (the art's own are only not sewn). */
$("ptClean").addEventListener("click", () => {
  if (!st.art) return;
  const by = new Map();
  for (const o of editObjects()) if (!st.edits[o.index]?.hidden) (by.get(o.index) ?? by.set(o.index, []).get(o.index)).push(o);
  const gone = specks([...by].map(([i, objs]) => [i, boxOfObjs(objs)]), 10);
  pathNote = gone.length ? `Took out ${gone.length} speck${gone.length > 1 ? "s" : ""} under 1 mm.` : "No specks under 1 mm.";
  if (!gone.length) return renderPath();
  for (const i of gone) removeObject(i);
  edited(true);
});

/* ───────────── Design: group colours; simplify design (merge alike threads, take out small objects, sew across short gaps) ───────────── */
let dsNote = "";
/** The objects sewn now, one item each: number, colour and the ground it covers (design.js). */
const sewnItems = () => designItems(editObjects().filter((o) => !st.edits[o.index]?.hidden));
function renderDesign() {
  const p = st.file?.kind === "art" ? st.pattern : null, n = p ? p.count(COLOR_CHANGE) : null, saved = p?.meta?.bridged ?? 0;
  $("dsTitle").textContent = n == null ? "" : `${n} colour change${n === 1 ? "" : "s"}`;
  const gap = st.bridge > 0 ? `Sewing across gaps under ${st.bridge} mm: ${saved} cut${saved === 1 ? "" : "s"} saved.` : "";
  const ov = st.overlaps ? "Overlaps removed: fill under a later object is sewn only 0.5 mm in under its edge." : "";
  $("dsNote").textContent = [dsNote, ov, gap].filter(Boolean).join(" ");
  $("dsGroup").disabled = $("dsSimplify").disabled = $("dsOverlaps").disabled = !st.art;
  $("dsOverlaps").checked = !!st.overlaps;
}
/** Group colours: each thread's objects sewn together where nothing they overlap is passed; the rest keep their place. */
$("dsGroup").addEventListener("click", () => {
  if (!st.art) return;
  let r;
  try { r = groupColours(sewnItems()); } catch (e) { dsNote = `Could not work out the overlaps: ${e.message ?? e}`; return renderDesign(); }
  if (r.after >= r.before) { dsNote = `Colour changes stay at ${r.before}: every change left is needed to keep what lies on top on top.`; return renderDesign(); }
  const moved = new Set(r.order), slots = st.order.map((i, k) => (moved.has(i) ? k : -1)).filter((k) => k >= 0), order = st.order.slice();
  r.order.forEach((id, k) => { order[slots[k]] = id; });
  st.order = order;
  dsNote = `Grouped colours: ${r.before} colour changes to ${r.after}.`;
  edited(true);
});
/** Remove overlaps: a design-wide option (art.js removeOverlaps), one undo step. */
$("dsOverlaps").addEventListener("change", () => { if (!st.art) return; st.overlaps = $("dsOverlaps").checked; edited(true); });
$("dsSimplify").addEventListener("click", () => {
  if (!st.art) return;
  const items = sewnItems(), n = new Set(items.map((x) => x.color)).size;
  $("smThreadsNow").textContent = `${n} thread${n === 1 ? "" : "s"} now.`;
  $("smThreads").max = String(Math.max(1, n));
  $("smThreads").value = String(Math.max(1, n - 1));
  const small = specks(items.map((x) => [x.id, x.box]), (parseFloat($("smDropMm").value) || 1) * 10).length;
  $("smDropNow").textContent = `${small} object${small === 1 ? "" : "s"} that small now.`;
  $("smBridge").checked = st.bridge > 0;
  if (st.bridge > 0) $("smBridgeMm").value = String(st.bridge);
  $("simpDlg").showModal();
});
$("smDropMm").addEventListener("input", () => {
  const mm = parseFloat($("smDropMm").value), small = mm > 0 ? specks(sewnItems().map((x) => [x.id, x.box]), mm * 10).length : 0;
  $("smDropNow").textContent = `${small} object${small === 1 ? "" : "s"} that small now.`;
});
$("simpDlg").addEventListener("close", () => { if ($("simpDlg").returnValue === "apply") simplifyDesign(); });
/** The dialog's choices, as one step: threads merged (colour edits), small objects taken out, and the gap setting. */
function simplifyDesign() {
  const said = [];
  let changed = false;
  if ($("smMerge").checked) {
    const items = sewnItems(), before = new Set(items.map((x) => x.color)).size, want = parseInt($("smThreads").value, 10);
    const map = Number.isFinite(want) ? mergeThreads(items.map((x) => ({ color: x.color, weight: Math.max(1, geomArea(x.geom)) })), want) : new Map();
    for (const x of items) if (map.has(x.color)) editOf(x.id).color = map.get(x.color);
    const after = new Set(items.map((x) => map.get(x.color) ?? x.color)).size;
    said.push(after < before ? `merged ${before} threads to ${after}` : `threads stay at ${before}`);
    changed ||= after < before;
  }
  if ($("smDrop").checked) {
    const mm = parseFloat($("smDropMm").value);
    if (mm > 0) {
      const gone = specks(sewnItems().map((x) => [x.id, x.box]), mm * 10);
      for (const i of gone) removeObject(i);
      said.push(gone.length ? `took out ${gone.length} object${gone.length > 1 ? "s" : ""} under ${mm} mm` : `nothing under ${mm} mm`);
      changed ||= gone.length > 0;
    }
  }
  const b = $("smBridge").checked ? Math.min(10, Math.max(0, parseFloat($("smBridgeMm").value) || 0)) : 0;
  if (b !== st.bridge) { st.bridge = b; changed = true; }
  dsNote = said.length ? `${said.join(", ").replace(/^./, (c) => c.toUpperCase())}.` : "";
  if (changed) edited(true); else renderDesign();
}

/* ───────────── Tools: the strip on the canvas, panels, zoom and pan, and the keys ───────────── */
function setTool(t) {
  view.tool = t;
  for (const b of document.querySelectorAll(".toolstrip [data-tool]")) b.setAttribute("aria-pressed", String(b.dataset.tool === t));
  cv.classList.toggle("hand", t === "hand"); cv.classList.toggle("select", t === "select"); cv.classList.toggle("measure", t === "measure" || t === "angle" || t === "eyedrop"); cv.classList.toggle("lasso", t === "lasso"); cv.classList.toggle("shape", t === "shape" || t === "pen");
  if (t !== "pen" && penActive()) penFinish(false); // another tool ends the path as a line
  renderShapeBar();
  if (t !== "direct") cv.style.cursor = "";
  view.hint = null;
  draw();
}
/** Zoom by f about a point of the canvas (canvas pixels; the centre when none). */
function zoomBy(f, at) {
  const z = Math.min(16, Math.max(0.25, view.zoom * f));
  if (z === view.zoom) return;
  const ax = (at?.[0] ?? cv.width / 2) - cv.width / 2, ay = (at?.[1] ?? cv.height / 2) - cv.height / 2, r = z / view.zoom;
  view.pan = [ax - (ax - view.pan[0]) * r, ay - (ay - view.pan[1]) * r];
  view.zoom = z;
  draw();
}
function fitView() { view.zoom = 1; view.pan = [0, 0]; draw(); }
function renderTools() {
  $("toolStrip").hidden = !st.job;
  $("toolStrip").classList.toggle("noart", !st.art);
}
function openPanel(id) {
  const h = $(id).querySelector(".phead");
  h.setAttribute("aria-expanded", "true"); $(h.getAttribute("aria-controls")).hidden = false;
}
for (const h of document.querySelectorAll(".panel .phead")) h.addEventListener("click", () => {
  const open = h.getAttribute("aria-expanded") !== "true";
  h.setAttribute("aria-expanded", String(open)); $(h.getAttribute("aria-controls")).hidden = !open;
});
$("tSelect").addEventListener("click", () => setTool("select"));
$("tHand").addEventListener("click", () => setTool("hand"));
$("tMeasure").addEventListener("click", () => setTool("measure"));
$("tShape").addEventListener("click", () => setTool("shape"));
$("tPen").addEventListener("click", () => setTool("pen"));
$("tDirect").addEventListener("click", () => setTool("direct"));
$("tLasso").addEventListener("click", () => setTool("lasso"));
$("tAngle").addEventListener("click", () => setTool("angle"));
$("tEyedrop").addEventListener("click", () => setTool("eyedrop"));
$("tZoomIn").addEventListener("click", () => zoomBy(1.5));
$("tZoomOut").addEventListener("click", () => zoomBy(1 / 1.5));
$("tFit").addEventListener("click", fitView);
$("tPlay").addEventListener("click", () => $("tlPlay").click());
/** Where the canvas's pixels are on the page: the square canvas is shown contained (centred) in its element's box. */
const canvasFit = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / cv.width, r.height / cv.height) || 1; return { s, x: r.left + (r.width - cv.width * s) / 2, y: r.top + (r.height - cv.height * s) / 2 }; };
const canvasPoint = (e) => { const f = canvasFit(); return [(e.clientX - f.x) / f.s, (e.clientY - f.y) / f.s]; };
cv.addEventListener("wheel", (e) => {
  if (!st.job) return;
  e.preventDefault();
  zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), canvasPoint(e));
}, { passive: false });
// Drag to pan: with the Hand, or with any tool once zoomed in (a drag, not a tap, so a tap still selects).
let drag = null;
cv.addEventListener("pointerdown", (e) => {
  if (!st.job) return;
  if (view.tool === "measure" && e.button === 0 && view.map) return measureStart(e);
  if ((view.tool === "select" || view.tool === "direct") && e.button === 0 && view.map && st.art) { const m = markerAt(canvasPoint(e)); if (m) return endStart(e, m); }
  if (view.tool === "direct" && e.button === 0 && view.map && st.art) return directStart(e);
  if (view.tool === "lasso" && e.button === 0 && view.map && st.art) return lassoStart(e);
  if (view.tool === "shape" && e.button === 0 && view.map && st.art) return shapeStart(e);
  if (view.tool === "pen" && e.button === 0 && view.map && st.art) return penStart(e);
  if (view.tool === "angle" && e.button === 0 && view.map && st.art) return angleStart(e);
  if (view.tool === "eyedrop" && e.button === 0 && view.map && st.art) return eyedropStart(e);
  // the picked object: a handle resizes or turns it, a press inside its box moves it
  if (view.tool === "select" && e.button === 0 && st.sel != null && view.map) {
    const q = canvasPoint(e), r = 9 * view.map.dpr, hs = handles();
    const h = hs.find((x) => Math.hypot(x.x - q[0], x.y - q[1]) <= r);
    const nw = hs.find((x) => x.id === "nw"), se = hs.find((x) => x.id === "se");
    const inBox = nw && q[0] >= nw.x - 3 && q[0] <= se.x + 3 && q[1] >= nw.y - 3 && q[1] <= se.y + 3;
    if (h || inBox) {
      const bx = selBox();
      drag = { mode: h ? (h.id === "rot" ? "rot" : "scale") : "move", h: h?.id, x: e.clientX, y: e.clientY, start: toDesign(q), m0: matrixOf(st.sel), box: bx,
        centre: [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], anchor: h && h.id !== "rot" ? hs.find((x) => x.id === OPPOSITE[h.id]).p : null, moved: false, targets: h?.id === "rot" ? null : guideTargetsFor(st.sel) };
      view.dragged = false;
      cv.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (view.tool !== "hand" && view.zoom === 1 && e.button !== 1) return;
  drag = { x: e.clientX, y: e.clientY, pan: view.pan.slice(), moved: false };
  view.dragged = false;
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!drag && view.tool === "select" && st.sel != null && view.map) {
    const q = canvasPoint(e), hs = handles(), nw = hs.find((x) => x.id === "nw"), se = hs.find((x) => x.id === "se");
    const h = hs.find((x) => Math.hypot(x.x - q[0], x.y - q[1]) <= 9 * view.map.dpr);
    cv.style.cursor = markerAt(q) ? "pointer" : h ? (h.id === "rot" ? "grab" : { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" }[h.id])
      : nw && q[0] >= nw.x && q[0] <= se.x && q[1] >= nw.y && q[1] <= se.y ? "move" : "";
  }
  if (!drag && view.tool === "direct" && view.map) directHover(e);
  if (!drag && st.view === "density") densityHover(e);
  if (drag?.mode === "measure") return measureMove(e);
  if (drag?.mode === "point") return pointMove(e);
  if (drag?.mode === "lasso") return lassoMove(e);
  if (drag?.mode === "shape") return shapeMove(e);
  if (drag?.mode === "pen") return penDrag(e);
  if (drag?.mode === "angle") return angleMove(e);
  if (drag?.mode === "endpt") return endMove(e);
  if (!drag && view.tool === "pen" && view.map) penHover(e);
  if (drag?.mode) return transformDrag(e);
  if (!drag) return;
  const s = 1 / canvasFit().s, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true; cv.classList.add("drag");
  view.pan = [drag.pan[0] + dx * s, drag.pan[1] + dy * s];
  draw();
});
/** One step of a drag on the picked object: the outline follows; the stitches are planned when it is let go. */
function transformDrag(e) {
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
  drag.moved = true;
  const p = toDesign(canvasPoint(e)), s = drag.start;
  let D = IDENTITY;
  if (drag.mode === "move") {
    let dx = p[0] - s[0], dy = p[1] - s[1];
    let lock = {};
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy) * 2) { dy = 0; lock = { y: true }; } else if (Math.abs(dy) > Math.abs(dx) * 2) { dx = 0; lock = { x: true }; } else { const m = (Math.abs(dx) + Math.abs(dy)) / 2; dx = Math.sign(dx) * m; dy = Math.sign(dy) * m; lock = { x: true, y: true }; } }
    // smart guides: the box's edges and centre to the others' (Alt: not this time)
    view.guides = [];
    if (snapping(e)) ({ dx, dy, guides: view.guides } = snapMove(drag.box, dx, dy, drag.targets, guideReach(), lock));
    D = T(dx, dy);
  } else if (drag.mode === "rot") {
    const c = drag.centre;
    let t = Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(s[1] - c[1], s[0] - c[0]);
    if (e.shiftKey) t = Math.round(t / (Math.PI / 12)) * (Math.PI / 12);
    D = about(c, [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]);
  } else {
    const a = drag.anchor, h = drag.h;
    const ratio = (num, den) => (Math.abs(den) < 1e-6 ? 1 : num / den);
    let sx = /e|w/.test(h) ? ratio(p[0] - a[0], s[0] - a[0]) : 1, sy = /n|s/.test(h) ? ratio(p[1] - a[1], s[1] - a[1]) : 1;
    // a corner keeps proportions unless Shift is held; a side stretches one way
    if (h.length === 2 && !e.shiftKey) { const u = Math.abs(sx) > Math.abs(sy) ? sx : sy; sx = Math.sign(sx || 1) * Math.abs(u); sy = Math.sign(sy || 1) * Math.abs(u); }
    // smart guides: the side being dragged to the others' edges and centres
    view.guides = [];
    if (snapping(e)) {
      const bx = drag.box, edge = { x: /e/.test(h) ? bx[2] : /w/.test(h) ? bx[0] : null, y: /s/.test(h) ? bx[3] : /n/.test(h) ? bx[1] : null };
      ({ sx, sy, guides: view.guides } = snapScale(bx, a, sx, sy, edge, drag.targets, guideReach(), h.length === 2 && !e.shiftKey));
    }
    const clamp = (v) => (Math.abs(v) < 0.05 ? Math.sign(v || 1) * 0.05 : v);
    D = about(a, [clamp(sx), 0, 0, clamp(sy), 0, 0]);
  }
  transformSel(D, drag.m0);
  renderTransform(); draw();
}
const endDrag = () => {
  if (drag?.mode === "measure") return measureEnd();
  if (drag?.mode === "point") return pointEnd();
  if (drag?.mode === "lasso") return lassoEnd();
  if (drag?.mode === "shape") return shapeEnd();
  if (drag?.mode === "pen") return penUp();
  if (drag?.mode === "angle") return angleEnd();
  if (drag?.mode === "endpt") return endEnd();
  if (drag?.mode) { const moved = drag.moved; drag = null; view.guides = []; if (!moved) draw(); view.dragged = moved; if (moved) edited(true); setTimeout(() => { view.dragged = false; }, 0); return; }
  if (!drag) return; view.dragged = drag.moved; drag = null; cv.classList.remove("drag"); setTimeout(() => { view.dragged = false; }, 0); };
cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
cv.addEventListener("pointerleave", () => { if (view.dHover) { view.dHover = null; draw(); } });
document.addEventListener("keydown", (e) => {
  if (!st.job || e.target.closest?.("input, select, textarea")) return;
  if ((e.metaKey || e.ctrlKey) && !e.altKey && st.art) {
    const z = e.key.toLowerCase();
    if (z === "z") { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
    if (z === "y") { e.preventDefault(); return redo(); }
    if (z === "d" && st.sel != null) { e.preventDefault(); return duplicateSel(); }
    if (z === "c" && st.sel != null) { e.preventDefault(); return copySel(); }
    if (z === "v" && clip) { e.preventDefault(); return paste(); }
  }
  // a stitch file: ⌘Z takes back the last fix
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && !st.art && e.key.toLowerCase() === "z" && st.fixHist.length) { e.preventDefault(); return undoFix(); }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (penActive() && (k === "Enter" || k === "Escape")) { e.preventDefault(); return penFinish(false); }
  if (penActive() && (k === "Delete" || k === "Backspace")) { e.preventDefault(); view.pen.nodes.pop(); if (!view.pen.nodes.length) view.pen = null; return draw(); }
  const step = e.shiftKey ? 10 : 1, nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
  if (nudge && st.sel != null && st.art && !locked(st.sel)) { e.preventDefault(); transformSel(T(...nudge)); renderTransform(); return edited(); }
  if ((k === "Delete" || k === "Backspace") && st.sel != null && st.art) { e.preventDefault(); return deleteSel(); }
  const act = { v: () => setTool("select"), V: () => setTool("select"), h: () => setTool("hand"), H: () => setTool("hand"),
    a: () => st.art && setTool("direct"), A: () => st.art && setTool("direct"), q: () => st.art && setTool("lasso"), Q: () => st.art && setTool("lasso"),
    s: () => st.art && setTool("shape"), S: () => st.art && setTool("shape"), p: () => st.art && setTool("pen"), P: () => st.art && setTool("pen"), "/": () => st.art && setTool("angle"), e: () => st.art && setTool("eyedrop"), E: () => st.art && setTool("eyedrop"),
    u: () => toggleSmart(), U: () => toggleSmart(), i: () => setTool("measure"), I: () => setTool("measure"), g: () => toggleGrid(), G: () => toggleGrid(), n: () => toggleNeedles(), N: () => toggleNeedles(), o: () => toggleOrder(), O: () => toggleOrder(), r: () => toggleRulers(), R: () => toggleRulers(),
    "+": () => zoomBy(1.5), "=": () => zoomBy(1.5), "-": () => zoomBy(1 / 1.5), "0": fitView, " ": () => $("tlPlay").click(),
    "[": () => st.art && turnBy(-90), "]": () => st.art && turnBy(90), m: () => st.art && $("mirror").click(), M: () => st.art && $("mirror").click(),
    Escape: () => { if (view.measure) { view.measure = null; renderMeasure(); draw(); } else if (st.sel != null) { st.sel = null; renderObjects(); draw(); } } }[k];
  if (!act) return;
  e.preventDefault(); act();
});

/* ───────────── Steps ───────────── */
function doneOf(n) {
  if (n === 1) return !!st.job;
  if (n === 2) return !!st.job && st.seen.has(3);
  if (n === 3) return !!st.job && st.seen.has(4);
  return st.downloaded;
}
function setStep(n, scroll = true) {
  st.step = n; st.seen.add(n);
  renderSteps();
  if (scroll && phone()) $(`step${n}`).scrollIntoView({ block: "start", behavior: "smooth" });
}
function renderSteps() {
  for (let n = 1; n <= 4; n++) {
    const sec = $(`step${n}`), open = st.step === n;
    sec.classList.toggle("open", open);
    sec.classList.toggle("done", !open && doneOf(n));
    sec.querySelector(".badge").textContent = !open && doneOf(n) ? "✓" : String(n);
    sec.querySelector(".stbtn").setAttribute("aria-expanded", String(open));
    $(`step${n}Body`).hidden = !open;
  }
  const marks = $("mProg").children;
  for (let i = 0; i < 4; i++) { marks[i].className = st.step === i + 1 ? "cur" : doneOf(i + 1) ? "done" : ""; }
  $("mBack").disabled = st.step === 1;
  $("mNext").textContent = st.step === 4 ? (st.job?.files?.length ? "Download" : "Done") : `Next: ${["Machine", "Pre-flight", "Files"][st.step - 1]} →`;
}
document.querySelectorAll(".sstep .stbtn").forEach((b) => b.addEventListener("click", () => setStep(Number(b.closest(".sstep").dataset.step), false)));
document.querySelectorAll("button.next").forEach((b) => b.addEventListener("click", () => setStep(Number(b.dataset.next))));
$("mBack").addEventListener("click", () => setStep(Math.max(1, st.step - 1)));
$("mNext").addEventListener("click", () => { if (st.step < 4) setStep(st.step + 1); else if (!$("dlFiles").disabled) $("dlFiles").click(); });

/* ───────────── Inputs ───────────── */
$("pick").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", (e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ""; });
const drop = $("drop"), square = $("square");
for (const el of [drop, square]) {
  el.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("on"); });
  el.addEventListener("dragleave", () => drop.classList.remove("on"));
  el.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("on"); const f = e.dataTransfer?.files?.[0]; if (f) loadFile(f); });
}
drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file").click(); } });
$("trySample").addEventListener("click", async () => {
  try {
    const r = await fetch(new URL("./samples/logo.svg", import.meta.url));
    await loadFile(new File([await r.blob()], "logo.svg", { type: "image/svg+xml" }));
  } catch (e) { $("fileNote").textContent = `Could not load the sample: ${e.message ?? e}`; }
});
let sizeTimer = 0;
function setSize(wMm) {
  if (!st.art || !(wMm >= 5 && wMm <= 1000)) return;
  st.widthMm = Math.round(wMm * 10) / 10;
  clearTimeout(sizeTimer);
  sizeTimer = setTimeout(compileNow, 400);
}
$("widthMm").addEventListener("input", () => { const w = parseFloat($("widthMm").value); if (st.art && w) $("heightMm").value = Math.round(w * aspect()); setSize(w); });
$("heightMm").addEventListener("input", () => { const h = parseFloat($("heightMm").value); if (!st.art || !h) return; const w = h / aspect(); $("widthMm").value = Math.round(w); setSize(w); });
$("density").addEventListener("change", () => { const v = parseFloat($("density").value); st.spacing = Number.isFinite(v) ? v : null; compileNow(); });
/** The fabric menu, and the Fill rows menu's first choice: the fabric's own spacing. */
$("fabricType").innerHTML = Object.entries(FABRIC_TYPES).map(([k, f]) => `<option value="${k}">${esc(f.name)}</option>`).join("");
function renderFabricType() {
  const f = FABRIC_TYPES[st.fabricType];
  $("fabricType").value = st.fabricType;
  $("density").options[0].textContent = `As the fabric, ${f.fillSpacing} mm apart`;
  $("density").value = st.spacing == null ? "" : String(st.spacing);
  $("fabricNote").textContent = `Pull comp ${f.pullComp} mm, satin spacing ${f.satinSpacing} mm, fill underlay ${f.fillUnderlay ? "on" : "off"}, satin underlay ${f.satinUnderlay}. An object's own settings win.`;
}
$("fabricType").addEventListener("change", () => {
  st.fabricType = FABRIC_TYPES[$("fabricType").value] ? $("fabricType").value : "standard";
  store.set("fabricType", st.fabricType);
  renderFabricType(); renderEditor(); compileNow();
});

const byBrand = {};
for (const m of MACHINES) (byBrand[m.brand] ??= []).push(m);
$("brand").innerHTML = Object.keys(byBrand).sort().map((b) => `<option>${esc(b)}</option>`).join("");
function fillModels() {
  const list = byBrand[$("brand").value] ?? [];
  $("model").innerHTML = list.map((m) => `<option value="${esc(m.id)}">${esc(m.model)}</option>`).join("");
  if (list.some((m) => m.id === st.machine.id)) $("model").value = st.machine.id;
}
function setMachine(id) {
  st.machine = getMachine(id) ?? st.machine;
  store.set("machine", st.machine.id);
  if (st.cap && !(st.machine.hoops ?? []).some((h) => h.cap)) st.cap = false;
  st.marks.clear();
  refresh();
}
$("brand").value = st.machine.brand; fillModels();
$("brand").addEventListener("change", () => { fillModels(); setMachine($("model").value); });
$("model").addEventListener("change", () => setMachine($("model").value));
$("goods").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; st.cap = b.dataset.g === "cap"; refresh(); });
$("view").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  st.view = b.dataset.v;
  for (const x of $("view").querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b));
  view.dHover = null; renderDensityLegend();
  draw();
});
$("baseName").addEventListener("change", () => { $("baseName").value = $("baseName").value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 8); refresh(); });

/* ───────────── Projects: save and open (.embtable.json), autosave in IndexedDB (project.js) ───────────── */
const projectNow = () => projectOf({ ...st, machine: st.machine.id }, { baseName: $("baseName").value, notes: $("notes").value });
/** Put a project on the page: the design, its edits and the machine; art is stitched again. */
async function applyProject(pj) {
  hideRestore(); st.marks.clear(); st.downloaded = false; st.fixHist = []; st.fxBlock = 0; fxNote = ""; dsNote = "";
  view.zoom = 1; view.pan = [0, 0]; view.measure = null; renderMeasure();
  const m = pj.machine && getMachine(pj.machine);
  if (m) { st.machine = m; store.set("machine", m.id); $("brand").value = m.brand; fillModels(); }
  st.cap = !!pj.cap && (st.machine.hoops ?? []).some((h) => h.cap);
  if (pj.fabric) { st.fabric = pj.fabric; renderFabric(); }
  if (pj.notes) $("notes").value = pj.notes;
  if (pj.svg) {
    const art = readArt(pj.svg), d = pj.design;
    st.art = art; st.file = { name: pj.name, kind: "art", svg: pj.svg }; st.pattern = null;
    st.widthMm = d.widthMm >= 5 && d.widthMm <= 1000 ? d.widthMm : Math.round(art.widthMm);
    st.spacing = d.spacing; st.fabricType = FABRIC_TYPES[d.fabricType] ? d.fabricType : "standard";
    st.turn = d.turn; st.mirror = d.mirror; st.edits = d.edits; st.copies = d.copies; st.added = d.added; st.bridge = d.bridge; st.overlaps = d.overlaps;
    st.order = d.order.length ? d.order : art.objects.map((o) => o.index);
    st.sel = null; hist.undo = []; hist.redo = []; hist.last = null;
    $("widthMm").value = Math.round(st.widthMm); $("heightMm").value = Math.round(st.widthMm * aspect());
    renderFabricType();
  } else {
    const p = new Pattern();
    p.stitches = pj.stitch.stitches; p.threads = pj.stitch.threads; p.meta = { ...pj.stitch.meta, format: pj.stitch.format };
    st.pattern = p; st.art = null; st.file = { name: pj.name, kind: "stitch", format: pj.stitch.format || "dst" };
  }
  $("baseName").value = pj.baseName || pj.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 8) || "design";
  $("fileNote").textContent = "";
  if (st.file.kind === "art") await compileNow(); else refresh();
}
/** Autosave: the project kept in IndexedDB a moment after each change (nothing when no design is loaded). */
let autoTimer = 0;
function autosaveSoon() {
  clearTimeout(autoTimer);
  if (!st.file || (st.file.kind === "art" && !st.pattern)) return;
  autoTimer = setTimeout(() => { try { autosaveSet(projectNow()).catch(() => null); } catch { /* nothing to keep */ } }, 800);
}
function hideRestore() { $("restoreNote").hidden = true; }
$("projSave").addEventListener("click", () => {
  try { const pj = projectNow(); save(projectFileName(pj.name), new TextEncoder().encode(JSON.stringify(pj)), "application/json"); $("fileNote").textContent = `Saved the project as ${projectFileName(pj.name)}.`; }
  catch (e) { $("fileNote").textContent = e.message ?? String(e); }
});
$("projOpen").addEventListener("click", () => $("file").click());
$("restoreDiscard").addEventListener("click", async () => {
  clearTimeout(autoTimer);
  await autosaveClear();
  hideRestore();
  st.file = null; st.pattern = null; st.art = null; st.sel = null; st.fixHist = [];
  st.edits = {}; st.order = []; st.copies = []; st.added = []; hist.undo = []; hist.redo = []; hist.last = null;
  $("fileNote").textContent = "Discarded. Drop a design to start again.";
  refresh();
});
/** On load: the last design, if one was autosaved, with a note and a way to discard it. */
async function restoreAutosave() {
  let raw = null;
  try { raw = await autosaveGet(); } catch { raw = null; }
  if (!raw || st.file) return;
  try {
    const pj = readProject(raw);
    await applyProject(pj);
    const when = pj.savedAt ? new Date(pj.savedAt) : null;
    $("restoreText").textContent = `Restored your last design${when && !Number.isNaN(+when) ? `, from ${when.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : ""}.`;
    $("restoreNote").hidden = false;
  } catch { autosaveClear(); }
}

/* ───────────── Offline: the service worker (sw.js) keeps the page and the engine for use without a network ───────────── */
function offline() {
  try {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register(new URL("./sw.js", import.meta.url)).then(() => navigator.serviceWorker.ready).then((reg) => {
      // every file the page has loaded (modules, stylesheets, the sample) is handed to the worker to keep
      const urls = [location.href.split("#")[0], ...performance.getEntriesByType("resource").map((e) => e.name)];
      reg.active?.postMessage({ cache: urls });
    }).catch(() => null);
  } catch { /* no service workers here */ }
}

/* ───────────── Downloads ───────────── */
function save(name, bytes, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  const li = document.createElement("li");
  li.innerHTML = `<a href="${url}" download="${esc(name)}">${esc(name)}</a> <span class="small">${bytes.length != null ? `${(bytes.length / 1024).toFixed(1)} KB` : ""}</span>`;
  $("links").prepend(li);
}
$("dlFiles").addEventListener("click", () => {
  const job = st.job; if (!job) return;
  for (const f of job.files) if (f.bytes) save(f.name, f.bytes, "application/octet-stream");
  const other = $("otherFmt").value;
  if (other) {
    const base = ($("baseName").value || "design").slice(0, 8);
    try { save(`${base}.${other}`, write(job.prepared, other), "application/octet-stream"); } catch (e) { $("fileNote").textContent = e.message ?? String(e); }
  }
  st.downloaded = true; renderFiles(); renderSteps();
});
$("dlSheet").addEventListener("click", () => {
  const job = st.job; if (!job) return;
  const notes = $("notes").value.trim();
  const html = jobSheet(job.prepared, {
    name: $("baseName").value || "design", machine: st.machine, cap: st.cap, quantity: Math.max(1, parseInt($("qty").value, 10) || 1),
    preflight: job.pf, notes: { ...(st.file?.kind === "art" ? { Fabric: FABRIC_TYPES[st.fabricType].name } : {}), ...(notes ? { Notes: notes } : {}) },
  });
  save(`${$("baseName").value || "design"}-jobsheet.html`, new TextEncoder().encode(html), "text/html");
});
$("dlSvg").addEventListener("click", () => {
  const job = st.job; if (!job) return;
  save(`${$("baseName").value || "design"}-preview.svg`, new TextEncoder().encode(toSvg(job.prepared, { width: 900 })), "image/svg+xml");
});

/* ───────────── Theme ───────────── */
function renderTheme() {
  const t = document.documentElement.dataset.theme || "device";
  for (const b of document.querySelectorAll(".tseg button")) b.setAttribute("aria-pressed", String(b.dataset.t === t));
}
for (const seg of document.querySelectorAll(".tseg")) seg.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-t]"); if (!b) return;
  const t = b.dataset.t, d = document.documentElement;
  store.set("theme", t);
  d.dataset.theme = t;
  d.dataset.scheme = t === "device" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
  renderTheme(); draw();
});

/* ───────────── The workspace pin, and the page framed in an ADN page (the DTF Table's rules) ─────────────
   Framed in an ADN page the frame is as tall as the table and the page scrolls, not the table: --pin carries how far
   the page has scrolled past the frame's top (under the site and program headers) to the sticky offsets. */
const frameEl = (() => { try { return window.parent !== window ? window.frameElement : null; } catch { return null; } })();
function parentPin() {
  if (!frameEl) return null;
  try {
    const P = /** @type {any} */ (window.parent), d = P.document, fr = frameEl.getBoundingClientRect();
    const hdr = parseFloat(P.getComputedStyle(d.documentElement).getPropertyValue("--adn-hdr-h")) || 0; let top = hdr, held = hdr;
    d.querySelectorAll("[data-tool-header]").forEach((e) => { const r = e.getBoundingClientRect(); if (r.height) { top = Math.max(top, r.bottom); held += r.height; } });
    return { y: Math.max(0, Math.round(top - fr.top)), vh: Math.max(240, P.innerHeight - held) };
  } catch { return null; }
}
function syncSq() {
  const r = document.documentElement.style, pp = parentPin();
  r.setProperty("--pin", `${pp ? pp.y : 0}px`);
  if (!phone()) {
    document.body.classList.remove("nopin");
    const h = pp ? pp.vh : window.parent !== window ? 0 : window.innerHeight;
    if (h) r.setProperty("--wsh", `${h}px`); else r.removeProperty("--wsh");
    return;
  }
  const vh = pp ? pp.vh : window.innerHeight, navH = pp ? 0 : $("mNav").getBoundingClientRect().height;
  document.body.classList.toggle("nopin", vh - navH - $("square").getBoundingClientRect().height < 160);
}
window.addEventListener("resize", syncSq); window.addEventListener("scroll", syncSq, { passive: true });
if (frameEl) try { window.parent.document.addEventListener("scroll", syncSq, { passive: true, capture: true }); window.parent.addEventListener("resize", syncSq); } catch { /* other origin */ }
document.querySelectorAll("input[type=number]").forEach((i) => { /** @type {any} */ (i).inputMode = "decimal"; });
if (window.parent !== window) {
  document.body.classList.add("framed");
  window.addEventListener("scroll", () => { if (window.scrollY) window.scrollTo(0, 0); }, { passive: true });
  try { if (!window.parent.location.pathname.endsWith("/wall")) document.body.classList.add("inheader"); } catch { /* other origin */ }
}

/* ───────────── Start ───────────── */
renderTheme(); renderFabric(); renderFabricType(); renderUnits(); renderViewAids(); setStep(1, false); refresh(); syncSq(); restoreAutosave(); offline();
// For tests and the console: the state, and a way to load a file without the picker.
Object.assign(window, { embTable: { st, view, loadFile, handles, points: selPoints, undo, redo } });
