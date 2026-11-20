// Records what pyembroidery (the referee) reads from each test file, as counts and a SHA-256 of the full command
// list, into tests/expected/reference.json. Run when test files change: node benchmark/make-expected.mjs
// Needs python3 with pyembroidery 1.5.1 (pip install pyembroidery==1.5.1).
import { readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const dir = "test-files";
const files = readdirSync(dir).filter((f) => /\.(dst|pes|pec|exp|jef|vp3|u01|xxx)$/i.test(f)).sort();
const ref = JSON.parse(execFileSync("python3", ["-I", "benchmark/referee.py", ...files.map((f) => `${dir}/${f}`)], { maxBuffer: 1 << 28 }));
export const fingerprint = (stitches) => createHash("sha256").update(stitches.map((s) => s.join(",")).join(";")).digest("hex");
/**
 * pyembroidery reads U01's needle numbers as NEEDLE_SET (9); the table has no needle command. The needle set before
 * anything is sewn is dropped, and each later one counts as a colour change (5) where it is.
 */
function needlesAsChanges(stitches) {
  let sewn = false;
  return stitches.flatMap((s) => {
    if (s[2] === 0) sewn = true;
    if (s[2] !== 9) return [s];
    return sewn ? [[s[0], s[1], 5]] : [];
  });
}
const out = {};
for (const f of files) {
  const r = ref[`${dir}/${f}`];
  r.stitches = needlesAsChanges(r.stitches);
  const count = (c) => r.stitches.filter((s) => s[2] === c).length;
  out[f] = {
    commands: r.stitches.length,
    stitches: count(0), jumps: count(1), trims: count(2), stops: count(3), colourChanges: count(5),
    threads: r.threads,
    sha256: fingerprint(r.stitches),
  };
}
writeFileSync("tests/expected/reference.json", JSON.stringify({ referee: "pyembroidery 1.5.1", files: out }, null, 2) + "\n");
console.log(`wrote ${files.length} files`);
