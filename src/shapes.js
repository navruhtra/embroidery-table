// Shapes drawn on the page: rectangle (round corners), ellipse, polygon, star and line, as point lists in 0.1 mm.
// A shape is drawn by dragging from one corner to the other (Shift: square or circle; Alt: from the centre) and fills
// the box dragged; a line runs from where the drag started to where it ends (Shift: 45° steps).

/** The box dragged from a to b: [left, top, right, bottom]. square: as wide as high; centre: a is the middle. */
export function dragBox(a, b, { square = false, centre = false } = {}) {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  if (square) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m; }
  if (centre) return [a[0] - Math.abs(dx), a[1] - Math.abs(dy), a[0] + Math.abs(dx), a[1] + Math.abs(dy)];
  return [Math.min(a[0], a[0] + dx), Math.min(a[1], a[1] + dy), Math.max(a[0], a[0] + dx), Math.max(a[1], a[1] + dy)];
}

/** The end of a line from a to b, kept to 45° steps. */
export function snapAngle(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), r = Math.hypot(dx, dy) * Math.cos(Math.atan2(dy, dx) - t);
  return [a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)];
}

const arc = (cx, cy, rx, ry, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });

/** A rectangle with corners rounded by r (0.1 mm; at most half the shorter side), clockwise on screen from the top left. */
export function rectangle([a, b, c, d], r = 0) {
  r = Math.max(0, Math.min(r, (c - a) / 2, (d - b) / 2));
  if (r < 0.5) return [[a, b], [c, b], [c, d], [a, d]];
  const n = 8, P = Math.PI;
  return [...arc(a + r, b + r, r, r, P, 1.5 * P, n), ...arc(c - r, b + r, r, r, 1.5 * P, 2 * P, n), ...arc(c - r, d - r, r, r, 0, 0.5 * P, n), ...arc(a + r, d - r, r, r, 0.5 * P, P, n)];
}

/** An ellipse filling the box, in steps no longer than about 1 mm (at least 24). */
export function ellipse([a, b, c, d]) {
  const rx = (c - a) / 2, ry = (d - b) / 2, around = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const n = Math.max(24, Math.min(360, Math.ceil(around / 10)));
  return arc(a + rx, b + ry, rx, ry, -Math.PI / 2, 1.5 * Math.PI, n).slice(0, n);
}

/** A regular polygon of `sides` in the ellipse of the box, a corner at the top. */
export function polygon([a, b, c, d], sides = 6) {
  const n = Math.max(3, Math.min(64, Math.round(sides))), rx = (c - a) / 2, ry = (d - b) / 2;
  return Array.from({ length: n }, (_, i) => { const t = -Math.PI / 2 + (2 * Math.PI * i) / n; return [a + rx + rx * Math.cos(t), b + ry + ry * Math.sin(t)]; });
}

/** A star of `points` in the ellipse of the box, a point at the top; its inner corners at `inner` of the way out. */
export function star([a, b, c, d], points = 5, inner = 0.5) {
  const n = Math.max(3, Math.min(64, Math.round(points))), rx = (c - a) / 2, ry = (d - b) / 2, k = Math.max(0.05, Math.min(0.95, inner));
  return Array.from({ length: 2 * n }, (_, i) => { const t = -Math.PI / 2 + (Math.PI * i) / n, s = i % 2 ? k : 1; return [a + rx + rx * s * Math.cos(t), b + ry + ry * s * Math.sin(t)]; });
}

/**
 * The outline of a shape kind for a drag: a closed ring for the filled shapes, two points for a line.
 * @param {"rect"|"ellipse"|"polygon"|"star"|"line"} kind
 * @param {number[]} a where the drag started
 * @param {number[]} b where it is now
 * @param {{square?: boolean, centre?: boolean, radius?: number, sides?: number, points?: number}} o radius in 0.1 mm
 */
export function shapePoints(kind, a, b, o = {}) {
  if (kind === "line") return [a, o.square ? snapAngle(a, b) : b];
  const box = dragBox(a, b, o);
  if (kind === "ellipse") return ellipse(box);
  if (kind === "polygon") return polygon(box, o.sides ?? 6);
  if (kind === "star") return star(box, o.points ?? 5);
  return rectangle(box, o.radius ?? 0);
}

/**
 * The Pen's path through its nodes, as points. Each node is {p, in?, out?}: a corner has no handles; a smooth point
 * has handles either side (dragged out when it was placed). Each stretch between nodes is a cubic curve from p by out
 * and the next node's in, cut into steps of about 1 mm (a straight stretch is just its two ends). closed: the last
 * node joins the first (the first point is not repeated).
 * @param {{p: number[], in?: number[], out?: number[]}[]} nodes
 */
export function penPath(nodes, closed = false) {
  if (!nodes.length) return [];
  const out = [nodes[0].p.slice()];
  const spans = closed && nodes.length > 1 ? nodes.length : nodes.length - 1;
  for (let i = 0; i < spans; i++) {
    const A = nodes[i], B = nodes[(i + 1) % nodes.length], c1 = A.out ?? A.p, c2 = B.in ?? B.p;
    const curved = A.out || B.in;
    const n = curved ? Math.max(4, Math.min(64, Math.ceil((Math.hypot(c1[0] - A.p[0], c1[1] - A.p[1]) + Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) + Math.hypot(B.p[0] - c2[0], B.p[1] - c2[1])) / 10))) : 1;
    for (let j = 1; j <= n; j++) {
      const t = j / n, u = 1 - t;
      out.push([0, 1].map((k) => u * u * u * A.p[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * B.p[k]));
    }
  }
  if (closed && out.length > 1) out.pop(); // back at the first point
  return out;
}
