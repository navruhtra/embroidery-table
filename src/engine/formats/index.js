// Read and write by format name or file extension.

import { readDst, writeDst } from "./dst.js";
import { readExp, writeExp } from "./exp.js";
import { readJef, writeJef } from "./jef.js";
import { readPes, writePes, writePecFile } from "./pes.js";
import { readVp3, writeVp3 } from "./vp3.js";
import { readU01, writeU01 } from "./u01.js";
import { readXxx, writeXxx } from "./xxx.js";

export const FORMATS = {
  dst: { name: "Tajima DST", read: readDst, write: writeDst },
  pes: { name: "Brother PES", read: readPes, write: writePes },
  pec: { name: "Brother PEC", read: readPes, write: writePecFile },
  exp: { name: "Melco EXP", read: readExp, write: writeExp },
  jef: { name: "Janome JEF", read: readJef, write: writeJef },
  vp3: { name: "Pfaff / Viking VP3", read: readVp3, write: writeVp3 },
  u01: { name: "Barudan U01", read: readU01, write: writeU01 },
  xxx: { name: "Singer XXX", read: readXxx, write: writeXxx },
};

/** Format from the first bytes, falling back to the file extension. */
export function detect(bytes, filename = "") {
  const head = String.fromCharCode(...bytes.subarray(0, 8));
  if (head.startsWith("#PES") || head.startsWith("#PEC")) return head.startsWith("#PEC") ? "pec" : "pes";
  if (head.startsWith("%vsm%")) return "vp3";
  if (head.startsWith("LA:")) return "dst";
  const ext = filename.toLowerCase().split(".").pop();
  if (/^u\d\d$/.test(ext)) return "u01"; // Barudan numbers its files .U00 to .U99, all one format
  return FORMATS[ext] ? ext : null;
}

export function read(bytes, filename = "", opts) {
  const f = detect(bytes, filename);
  if (!f) throw new Error(`unknown embroidery format: ${filename}`);
  const p = FORMATS[f].read(bytes, opts);
  p.meta.format = f;
  return p;
}

export function write(pattern, format, opts) {
  const f = FORMATS[format.toLowerCase()];
  if (!f) throw new Error(`cannot write ${format}`);
  return f.write(pattern, opts);
}
