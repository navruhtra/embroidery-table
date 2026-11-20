// The design as the machine sees it: a list of needle commands at absolute positions.
//
// Units are 0.1 mm, x to the right and y DOWN (screen space). Each format's reader and writer converts
// to and from its own axis direction. A command is [x, y, cmd]: where the needle goes, and what it does
// on arrival. STITCH sews to the point. JUMP moves the frame without sewing. TRIM cuts the thread where
// the needle is. STOP pauses the machine (same thread). COLOR_CHANGE switches to the next thread.
// END closes the design.
//
// Command numbers match pyembroidery's (MIT), so tests can compare the two directly.

export const STITCH = 0, JUMP = 1, TRIM = 2, STOP = 3, END = 4, COLOR_CHANGE = 5;
export const COMMAND_NAMES = ["stitch", "jump", "trim", "stop", "end", "color change"];

export class Pattern {
  constructor() {
    /** @type {Array<[number, number, number]>} */
    this.stitches = [];
    /** @type {Array<{color:number, description?:string, catalog?:string, brand?:string}>} */
    this.threads = [];
    /** @type {Record<string, string>} */
    this.meta = {};
    this.x = 0;
    this.y = 0;
  }

  /** Relative helpers, as the readers walk deltas. */
  add(cmd, dx = 0, dy = 0) {
    this.x += dx;
    this.y += dy;
    this.stitches.push([this.x, this.y, cmd]);
  }
  stitch(dx, dy) { this.add(STITCH, dx, dy); }
  move(dx, dy) { this.add(JUMP, dx, dy); }
  trim() { this.add(TRIM); }
  stop() { this.add(STOP); }
  colorChange(dx = 0, dy = 0) { this.add(COLOR_CHANGE, dx, dy); }
  end() {
    const last = this.stitches[this.stitches.length - 1];
    if (!last || last[2] !== END) this.add(END);
  }
  /** Absolute helpers, for building designs. */
  addAbs(cmd, x, y) {
    this.x = x;
    this.y = y;
    this.stitches.push([x, y, cmd]);
  }

  /** [minX, minY, maxX, maxY] over every positioned command (pyembroidery's bounds: all commands). */
  bounds() {
    if (this.stitches.length === 0) return [0, 0, 0, 0];
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, y] of this.stitches) {
      if (x < a) a = x;
      if (y < b) b = y;
      if (x > c) c = x;
      if (y > d) d = y;
    }
    return [a, b, c, d];
  }

  /** Bounds over sewn points only: the footprint on the garment. */
  sewnBounds() {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, y, k] of this.stitches) {
      if (k !== STITCH) continue;
      if (x < a) a = x;
      if (y < b) b = y;
      if (x > c) c = x;
      if (y > d) d = y;
    }
    return a === Infinity ? [0, 0, 0, 0] : [a, b, c, d];
  }

  count(cmd) {
    let n = 0;
    for (const s of this.stitches) if (s[2] === cmd) n++;
    return n;
  }

  /** Colour blocks: each is the commands sewn with one thread (the COLOR_CHANGE starting the next is excluded). */
  colorBlocks() {
    const blocks = [];
    let cur = [];
    for (const s of this.stitches) {
      if (s[2] === COLOR_CHANGE) {
        blocks.push(cur);
        cur = [];
        continue;
      }
      cur.push(s);
    }
    blocks.push(cur);
    return blocks;
  }

  /** One thread per colour block. Missing ones are filled from a default set (as pyembroidery's fix_color_count). */
  threadsForBlocks() {
    const need = this.count(COLOR_CHANGE) + 1;
    const out = this.threads.slice(0, need);
    const filler = [0x000000, 0xff0000, 0x00a000, 0x0000ff, 0xffff00, 0xff00ff, 0x00ffff, 0x808080];
    while (out.length < need) out.push({ color: filler[out.length % filler.length], description: "Filler" });
    return out;
  }

  clone() {
    const p = new Pattern();
    p.stitches = this.stitches.map((s) => [s[0], s[1], s[2]]);
    p.threads = this.threads.map((t) => ({ ...t }));
    p.meta = { ...this.meta };
    return p;
  }
}

/**
 * Adds the cuts a machine makes on its own. Machines that have no trim command (DST; JEF by setting) cut on a
 * run of N jumps, or on a jump longer than a distance. A cut is only added after sewing (not at the start, not
 * after a colour change or cut). With clipping, a run of jumps that ends where it started (a written trim
 * signal) is removed. Ported from pyembroidery 1.5.1 EmbPattern.interpolate_trims (MIT).
 * @param {Pattern} pattern
 * @param {number|null} jumps run length that means a cut (null: never by count)
 * @param {number|null} distance 0.1 mm; a run moving further than this means a cut (null: never by distance)
 */
export function interpolateTrims(pattern, jumps = 3, distance = null, clipping = true) {
  const s = pattern.stitches;
  let i = -1, ie = s.length - 1, x = 0, y = 0;
  let jumpStart = 0, jumpCount = 0, jdx = 0, jdy = 0, jumping = false, trimmed = true;
  while (i < ie) {
    i++;
    const st = s[i];
    const dx = st[0] - x, dy = st[1] - y;
    x = st[0];
    y = st[1];
    const cmd = st[2];
    if (cmd === STITCH) { trimmed = false; jumping = false; }
    else if (cmd === COLOR_CHANGE || cmd === TRIM) { trimmed = true; jumping = false; }
    if (cmd !== JUMP) continue;
    if (!jumping) { jdx = 0; jdy = 0; jumpCount = 0; jumpStart = i; jumping = true; }
    jumpCount++;
    jdx += dx;
    jdy += dy;
    if (!trimmed && (jumpCount === jumps || (distance != null && (Math.abs(jdx) > distance || Math.abs(jdy) > distance)))) {
      const at = s[jumpStart - 1] ?? [0, 0];
      s.splice(jumpStart, 0, [at[0], at[1], TRIM]);
      jumpStart++;
      i++;
      ie++;
      trimmed = true;
    }
    if (clipping && jdx === 0 && jdy === 0) {
      s.splice(jumpStart, i + 1 - jumpStart);
      i = jumpStart - 1;
      ie = s.length - 1;
    }
  }
  return pattern;
}
