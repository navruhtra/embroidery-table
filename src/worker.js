// Compiles SVG art to stitches off the page's thread, so the page stays responsive on a big design (about 1 s).
// In: {id, svg, widthMm, heightMm, spacing}. Out: {id, stitches, threads, meta} or {id, error}.
import { compileArt } from "./art.js";

self.onmessage = (e) => {
  const { id, ...job } = e.data;
  try {
    const p = compileArt(job);
    self.postMessage({ id, stitches: p.stitches, threads: p.threads, meta: p.meta });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message ?? err) });
  }
};
