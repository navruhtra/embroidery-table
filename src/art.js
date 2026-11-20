// SVG art to a stitched design: the page's one call into the engine for art (worker.js runs it).
//
// The art is read once (readArt). Then each change on the page builds the objects again (artObjects):
//  - edits per object: hidden, thread colour, stitch type and its settings (in mm and degrees, as the page shows
//    them), so a fill can be sewn as an outline and a stroke as a satin or a running stitch;
//  - the sewing order (a list of the art's object numbers);
//  - turn (0, 90, 180, 270 degrees) and mirror, then a uniform scale so the drawn width is widthMm;
//  - then each object's own move, resize and rotate (edits[i].m, a matrix in the design's 0.1 mm), after the size is
//    set, so moving one object never rescales the rest.
// A fill's row angle turns with its object (turn, mirror and its own rotation), as the stitches would.
// Satin widths scale with the art; stitch length and row spacing do not (they are thread sizes, not art sizes).
import { svgToObjects } from "./engine/svg.js";
import { compile } from "./engine/compile.js";
import { bounds } from "./engine/geom.js";
import { insetShape } from "./engine/stitches/isolines.js";
import { band, footprint, geomBox, clip, RUN_WIDTH } from "./design.js";
import { toGeom, fromGeom, offsetShape } from "./paths.js";

const pointsOf = (o) => (o.type === "fill" ? (o.shape ?? []).flat() : o.type === "satin" ? [...(o.center ?? []), ...(o.railA ?? []), ...(o.railB ?? [])] : o.path ?? []);
const finite = (p) => Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** The box of objects in 0.1 mm, satins reaching half their width past the centre line. */
function boxOf(objects) {
  const pts = objects.flatMap(pointsOf).filter(finite);
  if (!pts.length) return null;
  const [a, b, c, d] = bounds(pts);
  const pad = Math.max(0, ...objects.filter((o) => o.type === "satin" && o.center).map((o) => Math.abs(o.width ?? 0) / 2));
  return [a - pad, b - pad, c + pad, d + pad];
}

/** The art's objects and its drawn size in mm (the bounds of the shapes, not the SVG page). */
export function readArt(svg) {
  const { objects } = svgToObjects(svg);
  const box = boxOf(objects);
  if (!box) throw new Error("no shapes to sew in this SVG (text must be converted to paths)");
  objects.forEach((o, i) => { o.index = i; });
  return { objects, box, widthMm: (box[2] - box[0]) / 10, heightMm: (box[3] - box[1]) / 10, counts: count(objects) };
}

function count(objects) {
  const n = { fill: 0, satin: 0, run: 0 };
  for (const o of objects) n[o.type] = (n[o.type] ?? 0) + 1;
  return n;
}

/** p through the matrix m = [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
export const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
/** m1 after m2. */
export const compose = (m1, m2) => [
  m1[0] * m2[0] + m1[2] * m2[1], m1[1] * m2[0] + m1[3] * m2[1],
  m1[0] * m2[2] + m1[2] * m2[3], m1[1] * m2[2] + m1[3] * m2[3],
  m1[0] * m2[4] + m1[2] * m2[5] + m1[4], m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
];
export const IDENTITY = [1, 0, 0, 1, 0, 0];
const validMatrix = (m) => Array.isArray(m) && m.length === 6 && m.every(Number.isFinite) && Math.abs(m[0] * m[3] - m[1] * m[2]) > 1e-6;
/** A row angle (degrees) carried through a matrix's turn and mirror. */
const turnAngle = (deg, m) => { const a = (deg * Math.PI) / 180, x = m[0] * Math.cos(a) + m[2] * Math.sin(a), y = m[1] * Math.cos(a) + m[3] * Math.sin(a); return Math.round(((Math.atan2(y, x) * 180) / Math.PI) * 100) / 100; };

/** Every point of an object through f; satin widths times k. */
function mapObject(o, f, k = 1) {
  if (o.type === "fill") return { ...o, shape: o.shape.map((r) => r.map(f)) };
  if (o.type === "satin") return { ...o, center: o.center?.map(f), railA: o.railA?.map(f), railB: o.railB?.map(f), width: o.width != null ? o.width * k : o.width };
  return { ...o, path: o.path.map(f) };
}

/** Scale the art by k about (ox, oy), moving that corner to 0, 0. */
export function scaleObjects(objects, k, ox = 0, oy = 0) {
  return objects.map((o) => mapObject(o, (p) => [(p[0] - ox) * k, (p[1] - oy) * k], k));
}

/**
 * Stitch styles (the Stitch panel's menu). A filled shape can be sewn as a tatami fill, a contour fill, a satin
 * border round its outline, a running outline, or a blanket (E-stitch) edge; a stroke as a satin column, a running
 * stitch, an E-stitch, or manual stitches (each point a needle point).
 */
export const KINDS = {
  fill: "Fill (tatami)", contour: "Contour fill", ripple: "Ripple", meander: "Meander", satinBorder: "Satin border", applique: "Appliqué", outline: "Outline (run)", estitch: "Blanket (E-stitch)",
  satin: "Satin column", run: "Running stitch", manual: "Manual stitches",
};
/** Styles not built yet, shown in the menu as coming (ZigZag has them). */
export const KINDS_LATER = { cross: "Cross-stitch", tartan: "Tartan" };
export const kindsFor = (o) => (o.type === "fill" ? ["fill", "contour", "ripple", "meander", "satinBorder", "applique", "outline", "estitch"] : ["satin", "run", "estitch", "manual"]);
export const kindOf = (o, e) => (e?.kind && kindsFor(o).includes(e.kind) ? e.kind : o.type);

/**
 * Every setting of every style, as the panel shows it (mm, degrees, counts, on/off, a choice). `adv` ones show under
 * "Show advanced settings" (or when changed). `tenth`: mm on the panel, 0.1 mm in the engine. Defaults are the
 * engine's own (fill.js, satin.js, run.js, contour.js).
 */
const SATIN_FIELDS = [
  { key: "width", label: "Width", unit: "mm", min: 0.5, max: 12, step: 0.1, def: 2, tenth: true },
  { key: "spacing", label: "Spacing", unit: "mm", min: 0.2, max: 1.5, step: 0.05, def: 0.4, tenth: true },
  { key: "pullComp", label: "Pull comp", unit: "mm", min: 0, max: 1, step: 0.05, def: 0.2, tenth: true },
  { key: "underlay", label: "Underlay", choices: ["auto", "none", "center", "contour", "zigzag"], def: "auto" },
  { key: "shortStitches", label: "Short stitches on curves", check: true, def: true },
  { key: "autoSpacing", label: "Auto spacing by width", check: true, def: true, adv: true },
  { key: "underlayInset", label: "Underlay inset", unit: "mm", min: 0, max: 2, step: 0.05, def: 0.4, tenth: true, adv: true },
  { key: "zigzagSpacing", label: "Zigzag underlay spacing", unit: "mm", min: 1, max: 6, step: 0.1, def: 3, tenth: true, adv: true },
  { key: "maxStitch", label: "Split swings over", unit: "mm", min: 3, max: 12.1, step: 0.1, def: 7, tenth: true, adv: true },
];
const RUN_FIELDS = [
  { key: "length", label: "Stitch length", unit: "mm", min: 1, max: 7, step: 0.1, def: 2.5, tenth: true },
  { key: "triple", label: "Triple (bean)", check: true, def: false },
  { key: "corner", label: "Point on turns over", unit: "°", min: 5, max: 90, step: 1, def: 25, adv: true },
];
export const FIELDS = {
  fill: [
    { key: "angle", label: "Angle", unit: "°", min: -180, max: 180, step: 5, def: 0 },
    { key: "spacing", label: "Row spacing", unit: "mm", min: 0.2, max: 1.5, step: 0.05, def: 0.4, tenth: true },
    { key: "length", label: "Stitch length", unit: "mm", min: 1, max: 7, step: 0.1, def: 3, tenth: true },
    { key: "pullComp", label: "Pull comp", unit: "mm", min: 0, max: 1, step: 0.05, def: 0.2, tenth: true },
    { key: "underlay", label: "Underlay", check: true, def: true },
    { key: "stagger", label: "Stagger, rows", unit: "", min: 1, max: 8, step: 1, def: 3, adv: true },
    { key: "minLength", label: "Shortest end piece", unit: "mm", min: 0, max: 3, step: 0.1, def: 0.8, tenth: true, adv: true },
    { key: "minStitch", label: "Fold turns under", unit: "mm", min: 0, max: 1, step: 0.05, def: 0, tenth: true, adv: true },
    { key: "underlayInset", label: "Underlay inset", unit: "mm", min: 0, max: 3, step: 0.1, def: 0.8, tenth: true, adv: true },
    { key: "underlaySpacing", label: "Underlay row spacing", unit: "mm", min: 1, max: 8, step: 0.1, def: 3, tenth: true, adv: true },
    { key: "underlayLength", label: "Underlay stitch length", unit: "mm", min: 1, max: 7, step: 0.1, def: 3, tenth: true, adv: true },
  ],
  contour: [
    { key: "spacing", label: "Ring spacing", unit: "mm", min: 0.3, max: 5, step: 0.05, def: 0.4, tenth: true },
    { key: "length", label: "Stitch length", unit: "mm", min: 1, max: 7, step: 0.1, def: 2.5, tenth: true },
  ],
  ripple: [
    { key: "spacing", label: "Ring spacing", unit: "mm", min: 0.8, max: 10, step: 0.1, def: 2.5, tenth: true },
    { key: "length", label: "Stitch length", unit: "mm", min: 1, max: 7, step: 0.1, def: 2.5, tenth: true },
  ],
  meander: [
    { key: "scale", label: "Scale (path spacing)", unit: "mm", min: 1.5, max: 15, step: 0.5, def: 3, tenth: true },
    { key: "length", label: "Stitch length", unit: "mm", min: 1, max: 5, step: 0.1, def: 1.8, tenth: true },
    { key: "seed", label: "Pattern", unit: "", min: 1, max: 999, step: 1, def: 1 },
    { key: "margin", label: "Keep from the edge, cells", unit: "", min: 0.2, max: 1, step: 0.05, def: 0.35, adv: true },
  ],
  satinBorder: SATIN_FIELDS,
  satin: SATIN_FIELDS,
  outline: RUN_FIELDS,
  run: RUN_FIELDS,
  estitch: [
    { key: "width", label: "Prong length", unit: "mm", min: 0.5, max: 8, step: 0.1, def: 2, tenth: true },
    { key: "spacing", label: "Prong spacing", unit: "mm", min: 0.8, max: 8, step: 0.1, def: 2.5, tenth: true },
    { key: "side", label: "Side (lines)", choices: ["left", "right"], def: "left", adv: true },
  ],
  applique: [
    { key: "width", label: "Cover width", unit: "mm", min: 1, max: 8, step: 0.1, def: 3, tenth: true },
    { key: "spacing", label: "Cover spacing", unit: "mm", min: 0.2, max: 1.5, step: 0.05, def: 0.4, tenth: true },
    { key: "tackInset", label: "Tack-down inside the line", unit: "mm", min: 0, max: 3, step: 0.1, def: 0.6, tenth: true },
    { key: "pullComp", label: "Cover pull comp", unit: "mm", min: 0, max: 1, step: 0.05, def: 0.2, tenth: true, adv: true },
    { key: "underlay", label: "Cover underlay", choices: ["auto", "none", "center", "contour", "zigzag"], def: "auto", adv: true },
    { key: "length", label: "Placement stitch length", unit: "mm", min: 1, max: 5, step: 0.1, def: 2.5, tenth: true, adv: true },
  ],
  manual: [],
};
/** Defaults by style, in panel units (kept for callers of the first version). */
export const EDIT_DEFAULTS = Object.fromEntries(Object.entries(FIELDS).map(([k, fs]) => [k, Object.fromEntries(fs.map((f) => [f.key, f.def]))]));
const tenth = (v) => Math.round(v * 10 * 100) / 100;
/** Panel values to engine options. */
function engineOptions(kind, s) {
  const o = {};
  for (const f of FIELDS[kind]) if (s[f.key] !== undefined) o[f.key] = f.tenth ? tenth(s[f.key]) : f.check ? !!s[f.key] : s[f.key];
  return o;
}

/** One art object, edited, as engine objects (an outline is one running stitch per ring). */
function applyEdit(o, e = {}, k = 1, defaultSpacing = null, lin = IDENTITY) {
  const kind = kindOf(o, e);
  const color = Number.isFinite(e.color) ? e.color : o.color;
  const s = { ...EDIT_DEFAULTS[kind], ...(e.settings ?? {}) };
  const base = { color, name: o.name, index: o.index };
  const opts = engineOptions(kind, s);
  const rings = () => (o.shape ?? []).filter((r) => r.length > 2);
  if (kind === "fill") {
    if (e.settings?.spacing == null && defaultSpacing != null) opts.spacing = defaultSpacing;
    return [{ ...base, type: "fill", shape: o.shape, options: { ...opts, angle: turnAngle(s.angle, lin) } }];
  }
  if (kind === "contour" || kind === "ripple") return [{ ...base, type: "contour", shape: o.shape, options: opts }];
  if (kind === "meander") return [{ ...base, type: "meander", shape: o.shape, options: opts }];
  if (kind === "outline") return rings().map((r) => ({ ...base, type: "run", path: [...r, r[0]], options: opts }));
  if (kind === "applique") {
    // Appliqué, as shops sew it: the placement line, stop (lay the fabric); the tack-down a little inside it, stop
    // (trim the fabric close); then a satin cover over the cut edge.
    const r = rings(), run = { length: opts.length };
    // the tack-down: the outline moved evenly inward (a distance map, so small curves and corners stay even)
    const tack = opts.tackInset > 0 ? insetShape(o.shape, opts.tackInset) : r;
    return [
      ...r.map((ring, i) => ({ ...base, type: "run", path: [...ring, ring[0]], options: run, stopAfter: i === r.length - 1 })),
      ...tack.map((ring, i) => ({ ...base, type: "run", path: [...ring, ring[0]], options: run, stopAfter: i === tack.length - 1 })),
      ...r.map((ring) => ({ ...base, type: "satin", center: [...ring, ring[0]], width: opts.width, options: { spacing: opts.spacing, pullComp: opts.pullComp, underlay: s.underlay } })),
    ];
  }
  if (kind === "satinBorder") return rings().map((r) => ({ ...base, type: "satin", center: [...r, r[0]], width: opts.width, options: opts }));
  if (kind === "estitch" && o.type === "fill") return rings().map((r) => ({ ...base, type: "estitch", path: [...r, r[0]], inward: o.shape, options: opts }));
  const line = o.type === "satin" ? o.center ?? o.railA : o.path;
  if (kind === "satin") {
    // a stroke's own width unless one is set; a set width is in mm on the finished design
    const width = e.settings?.width != null ? opts.width : o.type === "satin" ? o.width : opts.width;
    return [{ ...base, type: "satin", center: line, width, options: opts }];
  }
  if (kind === "estitch") return [{ ...base, type: "estitch", path: line, options: { ...opts, side: s.side === "right" ? -1 : 1 } }];
  if (kind === "manual") return [{ ...base, type: "manual", path: line }];
  return [{ ...base, type: "run", path: line, options: opts }];
}

/* ───── Fabric presets: design-wide defaults under each object's own settings ─────
   Pull compensation from Wilcom's guideline (drill or cotton 0.20 mm, T-shirt 0.35 mm, fleece or jumper 0.40 mm;
   docs/RESEARCH.md W25); satin spacing 0.4 mm typical (W24). The rest (fill and satin spacing per fabric, satin
   underlay type, the cap and towel values) follow Wilcom's directions of change (W23: fleece more pull comp, wider
   spacing, heavy underlay; piqué a little looser, extra zigzag; stretch knit more pull comp, extra zigzag; caps
   tighter, a strong edge) with our own numbers, not yet sewn. Panel units: mm. */
export const FABRICS = {
  standard: { name: "Standard / twill", pullComp: 0.2, fillSpacing: 0.4, fillUnderlay: true, satinSpacing: 0.4, satinUnderlay: "auto" },
  pique: { name: "Piqué / polo knit", pullComp: 0.35, fillSpacing: 0.45, fillUnderlay: true, satinSpacing: 0.42, satinUnderlay: "zigzag" },
  fleece: { name: "Fleece", pullComp: 0.4, fillSpacing: 0.45, fillUnderlay: true, satinSpacing: 0.45, satinUnderlay: "zigzag" },
  capStructured: { name: "Structured cap", pullComp: 0.25, fillSpacing: 0.38, fillUnderlay: true, satinSpacing: 0.38, satinUnderlay: "contour" },
  capUnstructured: { name: "Unstructured cap", pullComp: 0.3, fillSpacing: 0.4, fillUnderlay: true, satinSpacing: 0.4, satinUnderlay: "zigzag" },
  towel: { name: "Towel", pullComp: 0.35, fillSpacing: 0.38, fillUnderlay: true, satinSpacing: 0.38, satinUnderlay: "zigzag" },
  jersey: { name: "Jersey / thin knit", pullComp: 0.35, fillSpacing: 0.45, fillUnderlay: true, satinSpacing: 0.45, satinUnderlay: "zigzag" },
};
/**
 * The design-wide settings for a style (panel units) from the fabric chosen (o.fabric). A fill row spacing chosen for
 * the whole design (o.spacing, the Fill rows menu) wins over the fabric's. An object's own settings win over both.
 */
export function designDefaults(kind, o = {}) {
  const f = FABRICS[o.fabric];
  if (!f) return {};
  const satin = { pullComp: f.pullComp, spacing: f.satinSpacing, underlay: f.satinUnderlay };
  if (kind === "fill") return o.spacing != null ? { pullComp: f.pullComp, underlay: f.fillUnderlay } : { pullComp: f.pullComp, spacing: f.fillSpacing, underlay: f.fillUnderlay };
  if (kind === "satin" || kind === "satinBorder" || kind === "applique") return satin;
  return {};
}
/** Edits with the design-wide settings under the object's own. */
function withDefaults(ob, e, o) {
  const d = designDefaults(kindOf(ob, e), o);
  return Object.keys(d).length ? { ...(e ?? {}), settings: { ...d, ...(e?.settings ?? {}) } } : e;
}

/* ───── Copying a style: copy and paste stitch settings, the eyedropper, select same style ─────
   A style is how an object is sewn: its kind and the settings set for it (defaults are not copied, so a satin stroke
   keeps its own width unless a width was set). */
/** Object o's style, to copy. */
export function styleOf(o, e) { return { kind: kindOf(o, e), settings: JSON.parse(JSON.stringify(e?.settings ?? {})) }; }
/** Object o's edits e with a copied style in place of its own (the rest of e kept), or null when o can't take it. */
export function withStyle(o, e = {}, style) {
  if (!style || !kindsFor(o).includes(style.kind)) return null;
  const out = { ...e, settings: JSON.parse(JSON.stringify(style.settings ?? {})) };
  if (style.kind === o.type) delete out.kind; else out.kind = style.kind;
  if (!Object.keys(out.settings).length) delete out.settings;
  return out;
}
/** Two objects sewn alike: the same kind, and every setting the same (a setting not set counts as its default). */
export function sameStyle(a, ea, b, eb) {
  const k = kindOf(a, ea);
  if (k !== kindOf(b, eb)) return false;
  const A = { ...EDIT_DEFAULTS[k], ...(ea?.settings ?? {}) }, B = { ...EDIT_DEFAULTS[k], ...(eb?.settings ?? {}) };
  return [...new Set([...Object.keys(A), ...Object.keys(B)])].every((key) => A[key] === B[key]);
}

/**
 * How the art is placed in the design: turn after mirror (G; y down, so 90 is a quarter turn clockwise on screen),
 * then the uniform scale k that makes it widthMm wide, from the turned art's top-left corner. GS is both, as a matrix.
 */
function frame(art, o = {}) {
  const t = (((o.turn ?? 0) % 360) + 360) % 360;
  const R = { 0: [1, 0, 0, 1], 90: [0, 1, -1, 0], 180: [-1, 0, 0, -1], 270: [0, -1, 1, 0] }[t] ?? [1, 0, 0, 1];
  const G = compose([...R, 0, 0], [o.mirror ? -1 : 1, 0, 0, 1, 0, 0]);
  const box = boxOf(art.objects.map((ob) => mapObject(ob, (p) => apply(G, p))));
  const k = o.widthMm && box ? (o.widthMm * 10) / (box[2] - box[0]) : 1;
  return { G, k, box, GS: compose([k, 0, 0, k, -box[0] * k, -box[1] * k], G) };
}

/* ───── Direct selection: single points of an object's outline moved (edits[i].points) ─────
   Points are kept in the art's own coordinates, so they stay put when the design is turned, mirrored or resized, and
   are applied before the object's own matrix (edits[i].m). Moving a point never rescales the rest of the design: the
   size is set from the art as drawn. */
/** An object's outline as point lists: a fill's rings, a satin's centre line (or its two rails), a run's path. */
export const linesOf = (o) => (o.type === "fill" ? o.shape : o.type === "satin" ? (o.center ? [o.center] : [o.railA, o.railB]) : [o.path]);
const withLines = (o, L) => (o.type === "fill" ? { ...o, shape: L } : o.type === "satin" ? (o.center ? { ...o, center: L[0] } : { ...o, railA: L[0], railB: L[1] }) : { ...o, path: L[0] });
/**
 * An art object with single points moved. points: {"line.point": [x, y]} in the art's coordinates (line is the
 * number of the ring or line in linesOf). A closed line's first and last points move together.
 */
export function movePoints(o, points) {
  if (!points || typeof points !== "object") return o;
  const L = linesOf(o).map((l) => l.slice());
  let moved = false;
  for (const [key, p] of Object.entries(points)) {
    const [r, j] = key.split(".").map(Number), line = L[r];
    if (!line?.[j] || !Array.isArray(p) || !finite(p)) continue;
    const orig = linesOf(o)[r], n = orig.length - 1, closed = n > 1 && orig[0][0] === orig[n][0] && orig[0][1] === orig[n][1];
    line[j] = [p[0], p[1]];
    if (closed && j === 0) line[n] = [p[0], p[1]];
    if (closed && j === n) line[0] = [p[0], p[1]];
    moved = true;
  }
  return moved ? withLines(o, L) : o;
}
function placeMovedPoints(art, edits = {}, byIndex, GS, k) {
  for (const ob of art.objects) if (edits[ob.index]?.points) byIndex.set(ob.index, mapObject(movePoints(ob, edits[ob.index].points), (p) => apply(GS, p), k));
}
/** The matrix from art object i's own coordinates to the design's (placement, then its own matrix); the page inverts it to put a dragged point back in the art. */
export function placement(art, o, i) {
  const { GS } = frame(art, o), m = o.edits?.[i]?.m;
  return validMatrix(m) ? compose(m, GS) : GS;
}
/**
 * The Angle tool: the fill angle setting (degrees, -90 to 90) that makes art object i's rows run along (dx, dy) in the
 * design. The setting is in the art's own frame and turns with the object (turnAngle), so the line is taken back
 * through the object's turn, mirror and own matrix. Rows are lines: 90 and -90 are the same rows.
 */
export function rowAngleFor(art, o, i, dx, dy) {
  const { G } = frame(art, o), m = o.edits?.[i]?.m;
  const lin = validMatrix(m) ? compose(m, G) : G, inv = invert([lin[0], lin[1], lin[2], lin[3], 0, 0]);
  if (!inv || !(Math.hypot(dx, dy) > 0)) return null;
  const x = inv[0] * dx + inv[2] * dy, y = inv[1] * dx + inv[3] * dy;
  let a = Math.round(((Math.atan2(y, x) * 180) / Math.PI) * 10) / 10;
  if (a > 90) a -= 180;
  if (a <= -90) a += 180;
  a = Math.round(a * 10) / 10;
  return Object.is(a, -0) ? 0 : a;
}
/** The inverse of a matrix (null when flat). */
export function invert(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  if (Math.abs(det) < 1e-12) return null;
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}

/* ───── Copies: duplicate and paste ─────
   A copy is a new entry {id, of}: the art object `of` again under the number `id`, with its own edits (edits[id]),
   so it can be moved, restitched or hidden on its own. Copies never change the design's size: that is set from the
   art as drawn. */
/* ───── Drawn objects: shapes and lines added on the page ─────
   Each is {id, type: "fill", shape} or {id, type: "run", path}, with a colour and a name, in the art's own
   coordinates (so it turns, mirrors and resizes with the art), sewn where the order puts it. Like copies, they never
   change the design's size. */
const goodLine = (l, n) => Array.isArray(l) && l.length >= n && l.every((p) => Array.isArray(p) && finite(p));
/** The art's objects and the drawn ones; a drawn object with too few points, or a number already taken, is left out. */
export function withAdded(art, added) {
  if (!Array.isArray(added) || !added.length) return art.objects;
  const taken = new Set(art.objects.map((ob) => ob.index)), out = [...art.objects];
  for (const a of added) {
    if (!a || !Number.isInteger(a.id) || taken.has(a.id)) continue;
    const color = Number.isFinite(a.color) ? a.color : 0, base = { index: a.id, color, name: a.name ?? "", drawn: true };
    if (a.type === "fill" && Array.isArray(a.shape) && a.shape.length && a.shape.every((r) => goodLine(r, 3))) out.push({ ...base, type: "fill", shape: a.shape });
    else if (a.type === "run" && goodLine(a.path, 2)) out.push({ ...base, type: "run", path: a.path });
    else continue;
    taken.add(a.id);
  }
  return out;
}
/** The matrix from the art's coordinates to the design's (turn, mirror and size): the page inverts it to put a drawn shape in the art. */
export const artMatrix = (art, o) => frame(art, o).GS;

/**
 * The art's objects and their copies, each copy as its source under its own number (copyOf: the source). A copy of
 * a missing object, or under a number already taken, is left out. A copy given a name (a test swatch's) carries it,
 * with copyName set.
 * @param {{objects: object[]}} art
 * @param {{id: number, of: number, name?: string}[]} [copies]
 */
export function withCopies(art, copies) {
  if (!Array.isArray(copies) || !copies.length) return art.objects;
  const by = new Map(art.objects.map((ob) => [ob.index, ob])), out = [...art.objects];
  for (const c of copies) {
    const src = by.get(c?.of);
    if (!src || !Number.isInteger(c.id) || by.has(c.id)) continue;
    const ob = { ...src, index: c.id, copyOf: src.copyOf ?? src.index, ...(typeof c.name === "string" && c.name ? { name: c.name, copyName: true } : {}) };
    by.set(c.id, ob); out.push(ob);
  }
  return out;
}

/**
 * The objects to sew, from the art and the page's choices.
 * @param {{objects: object[]}} art from readArt
 * @param {{widthMm?: number, spacing?: number, turn?: number, mirror?: boolean, edits?: Record<number, object>, order?: number[], copies?: {id: number, of: number}[], added?: object[]}} o
 * @returns {object[]} engine objects in sewing order, each with `index` (the art object it came from)
 */
export function artObjects(art, o = {}) {
  const { G, k, box, GS } = frame(art, o);
  const all = withCopies({ objects: withAdded(art, o.added) }, o.copies);
  let objs = all.map((ob) => mapObject(ob, (p) => apply(G, p)));
  objs = scaleObjects(objs, k, box[0], box[1]);
  const byIndex = new Map(objs.map((ob) => [ob.index, ob]));
  placeMovedPoints({ objects: all }, o.edits, byIndex, GS, k);
  const order = (o.order?.length ? o.order : all.map((ob) => ob.index)).filter((i) => byIndex.has(i));
  for (const ob of all) if (!order.includes(ob.index)) order.push(ob.index);
  const edits = o.edits ?? {};
  const out = order.filter((i) => !edits[i]?.hidden).flatMap((i) => {
    const m = validMatrix(edits[i]?.m) ? edits[i].m : null;
    const ob = m ? mapObject(byIndex.get(i), (p) => apply(m, p), Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))) : byIndex.get(i);
    return sewingOptions(applyEdit(ob, withDefaults(ob, edits[i], o), k, o.spacing ?? null, m ? compose(m, G) : G), edits[i], m ? compose(m, GS) : GS);
  });
  return o.removeOverlaps ? removeOverlaps(out) : out;
}

/* ───── Remove overlaps (design-wide, off unless asked): fill hidden under a later object is not sewn ─────
   Each fill (tatami or contour) loses the ground every object sewn after it covers, of any colour, less a margin:
   0.5 mm of the fill is kept under the top object's edge, so no gap opens when the fabric pulls. A fill on top
   covers its shape shrunk by the margin; a satin its band (the centre line offset by width/2) less the margin each
   side; an E-stitch its prongs' band. A running stitch (0.4 mm) is narrower than the margin twice over, so it
   takes nothing away. A fill with nothing left is not sewn. polygon-clipping difference (design.js clip). */
export const OVERLAP_KEEP = 5; // 0.5 mm, in 0.1 mm
/** The ground an engine object covers that a fill under it need not be sewn on, or [] (a multipolygon). */
export function coverOf(o, keep = OVERLAP_KEEP) {
  if (o.type === "fill" || o.type === "contour") { const s = offsetShape(o.shape, -keep); return s.length ? toGeom(s) : []; }
  if (o.type === "satin" && o.center) { const w = Math.abs(o.width ?? 0) - 2 * keep; return w > 0 ? band(o.center, w) : []; }
  if (o.type === "satin") { const s = offsetShape(fromGeom(footprint(o)), -keep); return s.length ? toGeom(s) : []; }
  if (o.type === "estitch") { const w = 2 * (o.options?.width ?? 20) - 2 * keep; return w > 0 ? band(o.path, w) : []; }
  if (o.type === "run") { const w = RUN_WIDTH - 2 * keep; return w > 0 ? band(o.path, w) : []; }
  return [];
}
/** Engine objects in sewing order with each fill less what is sewn over it later (see above). */
export function removeOverlaps(objs, keep = OVERLAP_KEEP) {
  // a cover the clipper can't work out takes nothing away (the fill is sewn whole, as without the option)
  const covers = objs.map((o) => { let g = []; try { g = coverOf(o, keep); } catch { g = []; } return { g, box: geomBox(g) }; });
  const out = [];
  objs.forEach((o, i) => {
    if (o.type !== "fill" && o.type !== "contour") return out.push(o);
    const A = toGeom(o.shape), boxA = geomBox(A), meet = (b) => b && boxA && b[0] < boxA[2] && boxA[0] < b[2] && b[1] < boxA[3] && boxA[1] < b[3];
    const over = covers.slice(i + 1).filter((c) => c.g.length && meet(c.box)).map((c) => c.g);
    if (!over.length) return out.push(o);
    const left = fromGeom(clip("difference", A, ...over));
    if (left.length) out.push({ ...o, shape: left, overlapsRemoved: true });
  });
  return out;
}

/**
 * How an object is sewn, from its edits, onto the engine objects it became: start and end points (kept in the art's
 * coordinates, so placed through M) on its first and last, reverse on each, and a trim or a stop after its last.
 */
export function sewingOptions(objs, e, M = IDENTITY) {
  if (!e || !objs.length) return objs;
  const at = (p) => (Array.isArray(p) && finite(p) ? apply(M, p) : null), start = at(e.start), end = at(e.end);
  if (!start && !end && !e.reverse && !e.trimAfter && !e.stopAfter) return objs;
  const out = objs.map((x) => ({ ...x })), last = out[out.length - 1];
  if (start) out[0].start = start;
  if (end) last.end = end;
  if (e.reverse) for (const x of out) x.reverse = true;
  if (e.trimAfter) last.trimAfter = true;
  if (e.stopAfter) last.stopAfter = true;
  return out;
}

/**
 * @param {{svg: string, widthMm?: number, spacing?: number, turn?: number, mirror?: boolean, edits?: object, order?: number[]}} job
 *   spacing: default fill row spacing in 0.1 mm
 * @returns {import('./engine/pattern.js').Pattern}
 */
export function compileArt(job) {
  const objects = artObjects(readArt(job.svg), job);
  if (!objects.length) throw new Error("every object is hidden");
  // sew across gaps under job.bridge mm instead of cutting (the Simplify design dialog; off unless set)
  return compile(objects, job.bridge > 0 ? { bridge: Math.round(job.bridge * 10) } : {});
}
