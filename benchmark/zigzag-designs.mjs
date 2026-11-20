// Benchmark designs for zigzag.mjs. Units: 0.1 mm = one SVG user unit, y down.
const circle = (cx, cy, r, n = 72, rev = false) => { const a = Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]); return rev ? a.reverse() : a; };
const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
const comb = (x, y, w, h, teeth) => { const pts = [[x, y], [x + w, y], [x + w, y + 80]]; const tw = w / (teeth * 2 - 1); for (let i = teeth - 1; i >= 0; i--) { const tx = x + i * 2 * tw; pts.push([tx + tw, y + 80], [tx + tw, y + h], [tx, y + h], [tx, y + 80]); } pts.pop(); pts.push([x, y + 80]); return pts.filter((p, i, a) => i === 0 || p[0] !== a[i-1][0] || p[1] !== a[i-1][1]); };
export const NAVY = 0x0b3162, RED = 0xb41943;
const K = [[0, 0], [2, 0], [2, 4], [5, 0], [7.5, 0], [3.8, 5], [7.5, 10], [5, 10], [2, 6.3], [2, 10], [0, 10]].map(([a, b]) => [350 + a * 25, 200 + b * 25]);
const S = [...Array.from({ length: 21 }, (_, i) => { const a = ((-20 - 12.5 * i) * Math.PI) / 180; return [500 + 90 * Math.cos(a), 290 + 80 * Math.sin(a)]; }), ...Array.from({ length: 20 }, (_, i) => { const a = ((-90 + 12.5 * (i + 1)) * Math.PI) / 180; return [500 + 90 * Math.cos(a), 450 + 80 * Math.sin(a)]; })];
const grid = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) grid.push([[100 + i * 150, 100 + j * 150], [180 + i * 150, 100 + j * 150], [180 + i * 150, 180 + j * 150], [100 + i * 150, 180 + j * 150]]);
export const designs = {
  letterK: [{ type: "fill", shape: [K], color: NAVY }],
  satinS: [{ type: "satin", center: S, width: 30, color: NAVY }],
  islands: [{ type: "fill", shape: grid, color: RED }],
  badge: [
    { type: "fill", shape: [star(300, 300, 250, 100)], color: NAVY },
    { type: "fill", shape: [circle(850, 300, 230), circle(850, 300, 110, 72, true)], color: RED },
    { type: "satin", center: [...circle(300, 300, 280, 120), circle(300, 300, 280, 120)[0]], width: 40, color: RED },
    { type: "satin", center: [[100, 800], [500, 760], [1000, 820]], width: 60, color: NAVY },
  ],
  comb: [
    { type: "fill", shape: [comb(100, 100, 800, 600, 7)], color: NAVY },
    { type: "fill", shape: [[[100, 760], [900, 760], [900, 860], [100, 860]]], color: NAVY },
  ],
  plate: [
    { type: "fill", shape: [[[100, 100], [1000, 100], [1000, 700], [100, 700]], circle(250, 250, 80, 48, true), circle(550, 250, 80, 48, true), circle(850, 250, 80, 48, true), circle(400, 520, 100, 48, true), circle(750, 520, 100, 48, true)], color: RED },
  ],
};
