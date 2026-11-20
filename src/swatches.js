// Test swatches: one object sewn several times in a grid, one setting stepped from copy to copy, to sew and compare
// before the real job (as shops sew a test "I" to tune density and underlay for a fabric). The copies are ordinary
// copies (art.js withCopies), each with its own settings and a name that says what it tests.

/** Decimal places of a field's step (0.05: 2; 1: 0). */
const places = (step) => { const s = String(step ?? 0); return s.includes(".") ? s.split(".")[1].length : 0; };

/**
 * `steps` values from `from` to `to`, evenly, rounded to the field's step and kept in its range; repeats (after
 * rounding) are dropped. 2 to 25 steps.
 * @param {{step?: number, min?: number, max?: number}} [field]
 */
export function stepValues(from, to, steps, field = {}) {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
  const n = Math.max(2, Math.min(25, Math.round(Number.isFinite(steps) ? steps : 2))), dp = places(field.step);
  const lo = Number.isFinite(field.min) ? field.min : -Infinity, hi = Number.isFinite(field.max) ? field.max : Infinity;
  const out = [];
  for (let k = 0; k < n; k++) {
    const v = Math.min(hi, Math.max(lo, Number((from + ((to - from) * k) / (n - 1)).toFixed(dp))));
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

/** Where each of n swatches goes from the first, in a grid about as wide as tall: [dx, dy] in the units of w, h, gap. */
export function gridOffsets(w, h, n, gap) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
  return Array.from({ length: n }, (_, k) => [(k % cols) * (w + gap), Math.floor(k / cols) * (h + gap)]);
}

/** A swatch's name: its number, then the setting and its value. */
export const swatchName = (k, field, v) => `Swatch ${k + 1}: ${field.label} ${v}${field.unit ? (field.unit === "°" ? "°" : ` ${field.unit}`) : ""}`;
