// SVG art to stitch objects, the way ZigZag reads SVG: a filled shape becomes a tatami fill (its subpaths are the
// rings, even-odd or nonzero as the SVG says); a stroke 1 mm or wider becomes a satin along the stroke's centre line
// at the stroke's width; a thinner stroke becomes a running stitch. Objects keep document order (sewing order) and
// their colour.
//
// Covers: path (all commands, arcs and curves flattened), rect (with rx/ry), circle, ellipse, line, polyline,
// polygon; nested <g> and <svg>; transform (matrix, translate, scale, rotate, skewX, skewY); presentation
// attributes and style=""; inherited fill/stroke/fill-rule/stroke-width/display/visibility; opacity 0 and
// fill="none" skipped; viewBox with width/height in mm, cm, in, pt, pc, px (96 per inch). Units out: 0.1 mm.
// Not covered: text (convert to paths), gradients (first stop colour), clip paths, masks, <use>, CSS classes.
// Works in a browser and in Node (no DOM needed).

const UNIT_MM = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, "": 25.4 / 96 };
const TOL = 0.3; // flattening tolerance, 0.03 mm

const NAMED = {
  black: 0x000000, white: 0xffffff, red: 0xff0000, green: 0x008000, blue: 0x0000ff, yellow: 0xffff00,
  navy: 0x000080, maroon: 0x800000, gray: 0x808080, grey: 0x808080, silver: 0xc0c0c0, orange: 0xffa500,
  purple: 0x800080, teal: 0x008080, lime: 0x00ff00, aqua: 0x00ffff, cyan: 0x00ffff, fuchsia: 0xff00ff,
  magenta: 0xff00ff, olive: 0x808000, brown: 0xa52a2a, pink: 0xffc0cb, gold: 0xffd700,
};

/** A CSS colour as 0xRRGGBB, or null for none / unparsable. */
export function parseColor(v, gradients = {}) {
  if (!v) return null;
  v = v.trim().toLowerCase();
  if (v === "none" || v === "transparent") return null;
  const url = /^url\(#([^)]+)\)/.exec(v);
  if (url) return gradients[url[1]] ?? null;
  if (v[0] === "#") {
    let h = v.slice(1);
    if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
    const n = parseInt(h.slice(0, 6), 16);
    return Number.isNaN(n) ? null : n;
  }
  const rgb = /^rgba?\(([^)]+)\)/.exec(v);
  if (rgb) {
    const [r, g, b] = rgb[1].split(/[\s,\/]+/).map((x) => (x.endsWith("%") ? (parseFloat(x) * 255) / 100 : parseFloat(x)));
    return ((Math.round(r) & 255) << 16) | ((Math.round(g) & 255) << 8) | (Math.round(b) & 255);
  }
  return NAMED[v] ?? null;
}

// ---- A small XML reader: elements with attributes, nesting; text and comments ignored.
function parseXml(src) {
  const root = { name: "#root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\?[\s\S]*?\?>|<\/\s*([\w:.-]+)\s*>|<\s*([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[1]) {
      // Close: pop to the matching element.
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].name === m[1]) { stack.length = i; break; }
    } else if (m[2]) {
      const attrs = {};
      for (const a of m[3].matchAll(/([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) attrs[a[1]] = decode(a[3] ?? a[4]);
      const el = { name: m[2].replace(/^svg:/, ""), attrs, children: [] };
      stack[stack.length - 1].children.push(el);
      if (!m[4]) stack.push(el);
    }
  }
  return root;
}
const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

// ---- 2D affine transforms [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f.
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const scaleOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

export function parseTransform(s) {
  let m = I;
  if (!s) return m;
  for (const t of s.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    const v = t[2].trim().split(/[\s,]+/).map(Number);
    let n = I;
    switch (t[1]) {
      case "matrix": n = v.slice(0, 6); break;
      case "translate": n = [1, 0, 0, 1, v[0] || 0, v[1] || 0]; break;
      case "scale": n = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0]; break;
      case "rotate": {
        const a = ((v[0] || 0) * Math.PI) / 180, c = Math.cos(a), s2 = Math.sin(a);
        n = [c, s2, -s2, c, 0, 0];
        if (v.length >= 3) n = mul(mul([1, 0, 0, 1, v[1], v[2]], n), [1, 0, 0, 1, -v[1], -v[2]]);
        break;
      }
      case "skewX": n = [1, 0, Math.tan(((v[0] || 0) * Math.PI) / 180), 1, 0, 0]; break;
      case "skewY": n = [1, Math.tan(((v[0] || 0) * Math.PI) / 180), 0, 1, 0, 0]; break;
    }
    m = mul(m, n);
  }
  return m;
}

// ---- Path data to subpaths (lists of points, with a closed flag), curves flattened.
export function parsePath(d, tol = TOL) {
  const toks = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  const subs = [];
  let i = 0, cmd = "", cur = [0, 0], start = [0, 0], sub = null, lastCtrl = null, lastCmd = "";
  const num = () => parseFloat(toks[i++]);
  const isNum = () => i < toks.length && !/^[a-zA-Z]$/.test(toks[i]);
  const begin = (p) => { sub = { pts: [p], closed: false }; subs.push(sub); };
  const lineTo = (p) => { if (!sub) begin(cur.slice()); sub.pts.push(p); };
  const cubic = (p0, p1, p2, p3) => {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
    const n = Math.min(200, Math.max(2, Math.ceil(Math.sqrt(len / tol) * 1.5)));
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t;
      lineTo([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    }
  };
  const quad = (p0, p1, p2) => cubic(p0, [p0[0] + (2 / 3) * (p1[0] - p0[0]), p0[1] + (2 / 3) * (p1[1] - p0[1])], [p2[0] + (2 / 3) * (p1[0] - p2[0]), p2[1] + (2 / 3) * (p1[1] - p2[1])], p2);
  while (i < toks.length) {
    if (!isNum()) cmd = toks[i++];
    else if (!cmd) { i++; continue; }
    const rel = cmd === cmd.toLowerCase() && cmd !== "z";
    const R = (p) => (rel ? [p[0] + cur[0], p[1] + cur[1]] : p);
    switch (cmd.toUpperCase()) {
      case "M": {
        const p = R([num(), num()]);
        begin(p);
        cur = p; start = p;
        cmd = rel ? "l" : "L"; // further pairs are lines
        lastCtrl = null;
        lastCmd = "M";
        continue;
      }
      case "L": { const p = R([num(), num()]); lineTo(p); cur = p; lastCtrl = null; break; }
      case "H": { const x = num(); const p = [rel ? cur[0] + x : x, cur[1]]; lineTo(p); cur = p; lastCtrl = null; break; }
      case "V": { const y = num(); const p = [cur[0], rel ? cur[1] + y : y]; lineTo(p); cur = p; lastCtrl = null; break; }
      case "C": {
        const p1 = R([num(), num()]), p2 = R([num(), num()]), p3 = R([num(), num()]);
        cubic(cur, p1, p2, p3); lastCtrl = { c: p2, q: false }; cur = p3; break;
      }
      case "S": {
        const p1 = lastCtrl && !lastCtrl.q ? [2 * cur[0] - lastCtrl.c[0], 2 * cur[1] - lastCtrl.c[1]] : cur;
        const p2 = R([num(), num()]), p3 = R([num(), num()]);
        cubic(cur, p1, p2, p3); lastCtrl = { c: p2, q: false }; cur = p3; break;
      }
      case "Q": { const p1 = R([num(), num()]), p2 = R([num(), num()]); quad(cur, p1, p2); lastCtrl = { c: p1, q: true }; cur = p2; break; }
      case "T": {
        const p1 = lastCtrl && lastCtrl.q ? [2 * cur[0] - lastCtrl.c[0], 2 * cur[1] - lastCtrl.c[1]] : cur;
        const p2 = R([num(), num()]); quad(cur, p1, p2); lastCtrl = { c: p1, q: true }; cur = p2; break;
      }
      case "A": {
        const rx = Math.abs(num()), ry = Math.abs(num()), rot = num(), large = num(), sweep = num();
        const p = R([num(), num()]);
        arc(cur, rx, ry, rot, !!large, !!sweep, p, lineTo, tol);
        cur = p; lastCtrl = null; break;
      }
      case "Z": {
        if (sub) { sub.closed = true; }
        cur = start; sub = null; lastCtrl = null;
        break;
      }
      default: i++; // unknown command: skip a token
    }
    lastCmd = cmd;
  }
  return subs.filter((s) => s.pts.length > 1);
}

/** Endpoint arc (SVG implementation notes F.6) flattened through lineTo. */
function arc(p0, rx, ry, phiDeg, large, sweep, p1, lineTo, tol) {
  if (rx === 0 || ry === 0) { lineTo(p1); return; }
  const phi = (phiDeg * Math.PI) / 180, c = Math.cos(phi), s = Math.sin(phi);
  const dx = (p0[0] - p1[0]) / 2, dy = (p0[1] - p1[1]) / 2;
  const x1 = c * dx + s * dy, y1 = -s * dx + c * dy;
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1, den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  let k = Math.sqrt(Math.max(0, num / den));
  if (large === sweep) k = -k;
  const cx1 = (k * rx * y1) / ry, cy1 = (-k * ry * x1) / rx;
  const cx = c * cx1 - s * cy1 + (p0[0] + p1[0]) / 2, cy = s * cx1 + c * cy1 + (p0[1] + p1[1]) / 2;
  const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
  const t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const r = Math.max(rx, ry);
  const n = Math.max(2, Math.ceil(Math.abs(dt) / (2 * Math.acos(Math.max(-1, 1 - tol / r)))));
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    lineTo(i === n ? p1 : [c * x - s * y + cx, s * x + c * y + cy]);
  }
}

function ellipsePts(cx, cy, rx, ry, tol) {
  const r = Math.max(rx, ry), n = Math.max(8, Math.ceil((2 * Math.PI) / (2 * Math.acos(Math.max(-1, 1 - tol / r)))));
  return Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);
}

/** One element's geometry as subpaths in its own user units. */
function shapeOf(el, tol) {
  const a = el.attrs, f = (k, d = 0) => (a[k] == null ? d : parseFloat(a[k]) || 0);
  switch (el.name) {
    case "path": return parsePath(a.d || "", tol);
    case "rect": {
      const x = f("x"), y = f("y"), w = f("width"), h = f("height");
      if (w <= 0 || h <= 0) return [];
      let rx = a.rx != null ? f("rx") : a.ry != null ? f("ry") : 0, ry = a.ry != null ? f("ry") : rx;
      rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
      if (!rx || !ry) return [{ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true }];
      return parsePath(`M${x + rx},${y}H${x + w - rx}A${rx},${ry} 0 0 1 ${x + w},${y + ry}V${y + h - ry}A${rx},${ry} 0 0 1 ${x + w - rx},${y + h}H${x + rx}A${rx},${ry} 0 0 1 ${x},${y + h - ry}V${y + ry}A${rx},${ry} 0 0 1 ${x + rx},${y}Z`, tol);
    }
    case "circle": return f("r") > 0 ? [{ pts: ellipsePts(f("cx"), f("cy"), f("r"), f("r"), tol), closed: true }] : [];
    case "ellipse": return f("rx") > 0 && f("ry") > 0 ? [{ pts: ellipsePts(f("cx"), f("cy"), f("rx"), f("ry"), tol), closed: true }] : [];
    case "line": return [{ pts: [[f("x1"), f("y1")], [f("x2"), f("y2")]], closed: false }];
    case "polyline":
    case "polygon": {
      const v = (a.points || "").trim().split(/[\s,]+/).map(Number);
      const pts = [];
      for (let k = 0; k + 1 < v.length; k += 2) pts.push([v[k], v[k + 1]]);
      return pts.length > 1 ? [{ pts, closed: el.name === "polygon" }] : [];
    }
  }
  return [];
}

function lengthMm(v, fallback) {
  if (v == null) return fallback;
  const m = /^\s*([-+]?[\d.eE+-]+)\s*([a-z%]*)\s*$/.exec(v);
  if (!m || m[2] === "%") return fallback;
  return parseFloat(m[1]) * (UNIT_MM[m[2]] ?? UNIT_MM.px);
}

/**
 * @param {string} text SVG source
 * @param {{tolerance?:number}} [opts]
 * @returns {{objects: Array<object>, widthMm:number, heightMm:number}}
 */
export function svgToObjects(text, opts = {}) {
  const root = parseXml(text);
  const svg = findFirst(root, "svg");
  if (!svg) throw new Error("not an SVG");
  // Gradients and solid colours by id: first stop colour.
  const gradients = {};
  walkAll(svg, (el) => {
    if (/Gradient$/.test(el.name) && el.attrs.id) {
      const stop = el.children.find((c) => c.name === "stop");
      const style = stop ? styleOf(stop) : {};
      gradients[el.attrs.id] = parseColor(style["stop-color"] ?? stop?.attrs["stop-color"] ?? "#000");
    }
  });
  // User units to 0.1 mm.
  const vb = (svg.attrs.viewBox || "").trim().split(/[\s,]+/).map(Number);
  const hasVb = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  const wMm = lengthMm(svg.attrs.width, hasVb ? vb[2] * UNIT_MM.px : 100);
  const hMm = lengthMm(svg.attrs.height, hasVb ? vb[3] * UNIT_MM.px : 100);
  const sx = hasVb ? (wMm * 10) / vb[2] : UNIT_MM.px * 10, sy = hasVb ? (hMm * 10) / vb[3] : UNIT_MM.px * 10;
  const s = Math.min(sx, sy); // preserveAspectRatio meet, aligned at the origin
  const base = hasVb ? [s, 0, 0, s, -vb[0] * s, -vb[1] * s] : [sx, 0, 0, sy, 0, 0];
  const tol = (opts.tolerance ?? TOL) / s;
  const objects = [];
  const visit = (el, ctm, inh) => {
    const st = { ...inh, ...presentation(el) };
    if (st.display === "none" || /^(defs|clipPath|mask|symbol|marker|pattern|title|desc|metadata|style|linearGradient|radialGradient)$/.test(el.name)) return;
    const m = mul(ctm, parseTransform(el.attrs.transform));
    if (el.name === "g" || el.name === "svg" || el.name === "a" || el.name === "switch") {
      for (const c of el.children) visit(c, el === svg ? ctm : m, st);
      return;
    }
    if (st.visibility === "hidden" || parseFloat(st.opacity ?? "1") === 0) return;
    const subs = shapeOf(el, tol);
    if (!subs.length) return;
    const tp = (pts) => pts.map((p) => apply(m, p));
    const fill = parseColor(st.fill ?? "#000", gradients);
    if (fill != null && parseFloat(st["fill-opacity"] ?? "1") > 0 && el.name !== "line") {
      const rings = subs.map((sub) => tp(sub.pts)).filter((r) => r.length >= 3);
      if (rings.length) objects.push({ type: "fill", shape: nonzeroFix(rings, st["fill-rule"]), color: fill, name: el.attrs.id });
    }
    const stroke = parseColor(st.stroke, gradients);
    if (stroke != null && parseFloat(st["stroke-opacity"] ?? "1") > 0) {
      const width = (parseFloat(st["stroke-width"] ?? "1") || 0) * scaleOf(m);
      if (width > 0) for (const sub of subs) {
        const line = tp(sub.closed ? [...sub.pts, sub.pts[0]] : sub.pts);
        if (line.length < 2) continue;
        if (width >= 10) objects.push({ type: "satin", center: line, width, color: stroke, name: el.attrs.id });
        else objects.push({ type: "run", path: line, color: stroke, name: el.attrs.id });
      }
    }
  };
  visit(svg, base, {});
  return { objects, widthMm: wMm, heightMm: hMm };
}

/**
 * Nonzero fill as even-odd rings: a ring with filled ground on both sides (winding number non-zero just outside it
 * and just inside it, e.g. a letter's counter wound the same way as its outline in a nonzero font) changes nothing
 * under nonzero, so it is dropped; the rest are real edges. Even-odd shapes pass unchanged. (Deeply nested mixed
 * windings are approximated.)
 */
function nonzeroFix(rings, rule) {
  if (rule === "evenodd" || rings.length < 2) return rings;
  const signed = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a; };
  const inRing = (r, p) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
  return rings.filter((r, i) => {
    let outside = 0;
    rings.forEach((o, j) => { if (j !== i && inRing(o, r[0])) outside += Math.sign(signed(o)); });
    const inside = outside + Math.sign(signed(r));
    return !(outside !== 0 && inside !== 0);
  });
}

function styleOf(el) {
  const out = {};
  for (const part of (el.attrs.style || "").split(";")) {
    const k = part.indexOf(":");
    if (k > 0) out[part.slice(0, k).trim()] = part.slice(k + 1).trim();
  }
  return out;
}

const PRESENTATION = ["fill", "stroke", "stroke-width", "fill-rule", "display", "visibility", "opacity", "fill-opacity", "stroke-opacity"];
function presentation(el) {
  const out = {};
  for (const k of PRESENTATION) if (el.attrs[k] != null) out[k] = el.attrs[k];
  return { ...out, ...Object.fromEntries(Object.entries(styleOf(el)).filter(([k]) => PRESENTATION.includes(k))) };
}

function findFirst(el, name) {
  if (el.name === name) return el;
  for (const c of el.children) { const f = findFirst(c, name); if (f) return f; }
  return null;
}
function walkAll(el, fn) { fn(el); for (const c of el.children) walkAll(c, fn); }
