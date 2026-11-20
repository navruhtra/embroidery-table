// Projects: the whole design as one file (.embtable.json) to save and open again, and the same object kept in the
// browser's IndexedDB as an autosave. A project holds the art (the SVG as loaded) and every choice made on it:
// edits, sewing order, copies, drawn shapes, size, turn and mirror, fabric, the design options, the machine and the
// garment colour; or, for a stitch file, its stitches and threads as they are now (after any fixes).
export const PROJECT_KIND = "embroidery-table-project";
export const PROJECT_VERSION = 1;

const num = (v, d = null) => (Number.isFinite(v) ? v : d);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v, d = "") => (typeof v === "string" ? v : d);

/**
 * The project for a page's state.
 * @param {object} s the page's state: {file, widthMm, spacing, fabricType, turn, mirror, edits, order, copies, added,
 *   bridge, overlaps, machine (id), cap, fabric (garment colour), pattern (stitch files)}
 * @param {object} [extra] anything else to keep (file base name, notes, a machine profile of one's own)
 */
export function projectOf(s, extra = {}) {
  const f = s.file;
  if (!f) throw new Error("nothing to save: load a design first");
  const base = { kind: PROJECT_KIND, version: PROJECT_VERSION, savedAt: new Date().toISOString(), name: str(f.name, "design"), machine: s.machine ?? null, cap: !!s.cap, fabric: s.fabric ?? null, ...extra };
  if (f.kind === "art") {
    return {
      ...base, svg: f.svg,
      design: { widthMm: s.widthMm, spacing: s.spacing ?? null, fabricType: s.fabricType, turn: s.turn ?? 0, mirror: !!s.mirror, edits: s.edits ?? {}, order: s.order ?? [], copies: s.copies ?? [], added: s.added ?? [], bridge: s.bridge ?? 0, overlaps: !!s.overlaps },
    };
  }
  const p = s.pattern;
  if (!p) throw new Error("nothing to save: the stitch file did not read");
  return { ...base, stitch: { format: str(f.format), stitches: p.stitches.map((q) => [q[0], q[1], q[2]]), threads: p.threads.map((t) => ({ ...t })), meta: { ...p.meta } } };
}

/** A project file's text as a checked project: throws with a plain reason when it isn't one this table can open. */
export function readProject(text) {
  let j;
  try { j = typeof text === "string" ? JSON.parse(text) : text; } catch { throw new Error("not a project file (it is not JSON)"); }
  if (!j || j.kind !== PROJECT_KIND) throw new Error("not an Embroidery Table project");
  if (!(j.version >= 1 && j.version <= PROJECT_VERSION)) throw new Error(`a project from a newer Embroidery Table (version ${j.version}); this page reads version ${PROJECT_VERSION}`);
  const out = { name: str(j.name, "design"), savedAt: str(j.savedAt), machine: typeof j.machine === "string" ? j.machine : null, cap: !!j.cap, fabric: typeof j.fabric === "string" ? j.fabric : null, baseName: str(j.baseName), notes: str(j.notes), machineProfile: j.machineProfile && typeof j.machineProfile === "object" ? j.machineProfile : null };
  if (typeof j.svg === "string") {
    const d = obj(j.design);
    out.svg = j.svg;
    out.design = {
      widthMm: num(d.widthMm), spacing: num(d.spacing), fabricType: str(d.fabricType, "standard"), turn: [0, 90, 180, 270].includes(d.turn) ? d.turn : 0, mirror: !!d.mirror,
      edits: obj(d.edits), order: arr(d.order).filter(Number.isInteger), copies: arr(d.copies).filter((c) => c && Number.isInteger(c.id) && Number.isInteger(c.of)),
      added: arr(d.added).filter((a) => a && Number.isInteger(a.id)), bridge: Math.max(0, num(d.bridge, 0)), overlaps: !!d.overlaps,
    };
    return out;
  }
  const s = obj(j.stitch);
  const stitches = arr(s.stitches).filter((q) => Array.isArray(q) && q.length >= 3 && q.every(Number.isFinite));
  if (!stitches.length) throw new Error("the project has no design in it");
  out.stitch = { format: str(s.format), stitches: stitches.map((q) => [q[0], q[1], q[2]]), threads: arr(s.threads).filter((t) => t && Number.isFinite(t.color)), meta: obj(s.meta) };
  return out;
}

/** The project's file name: the design's, without its extension, then .embtable.json. */
export const projectFileName = (name) => `${(str(name, "design").replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "-") || "design").slice(0, 60)}.embtable.json`;

/* ───── Autosave: one project kept in IndexedDB ("embtable", store "projects", key "current"). Every call is
   wrapped: a private window, blocked storage or a browser without IndexedDB gives null or false, never a throw. ───── */
const DB = "embtable", STORE = "projects", KEY = "current";
function open() {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(STORE); } catch { /* already there */ } };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
function run(mode, f) {
  return open().then((db) => new Promise((resolve) => {
    if (!db) return resolve(null);
    try {
      const tx = db.transaction(STORE, mode), req = f(tx.objectStore(STORE));
      tx.oncomplete = () => { resolve(mode === "readonly" ? req.result ?? null : true); db.close(); };
      tx.onerror = tx.onabort = () => { resolve(null); db.close(); };
    } catch { resolve(null); try { db.close(); } catch { /* closed */ } }
  })).catch(() => null);
}
/** The autosaved project, or null. */
export const autosaveGet = () => run("readonly", (s) => s.get(KEY));
/** Keep a project as the autosave; true when kept. */
export const autosaveSet = (project) => run("readwrite", (s) => s.put(project, KEY)).then((ok) => ok === true);
/** Forget the autosave; true when done. */
export const autosaveClear = () => run("readwrite", (s) => s.delete(KEY)).then((ok) => ok === true);
