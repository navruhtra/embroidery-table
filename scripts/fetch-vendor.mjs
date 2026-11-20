// Download the Separation Table stylesheet at its pinned commit into src/vendor/separation-table/ (git-ignored), then
// check every file in src/vendor/ against src/vendor.sha256. The pins are in vendor-pins.mjs.
//   node scripts/fetch-vendor.mjs        (npm run setup)
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINE, rawUrl } from "./vendor-pins.mjs";
import { verifyVendor } from "./notices.mjs";

const vendor = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "vendor");
rmSync(join(vendor, "separation-table"), { recursive: true, force: true });
for (const [from, to] of Object.entries(ENGINE.files)) {
  const r = await fetch(rawUrl(ENGINE, from));
  if (!r.ok) throw new Error(`${ENGINE.repo}@${ENGINE.commit.slice(0, 7)} ${from}: HTTP ${r.status}`);
  const f = join(vendor, to); mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, Buffer.from(await r.arrayBuffer()));
}
const bad = verifyVendor();
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`Vendor files are ready and match vendor.sha256 (Separation Table at ${ENGINE.commit.slice(0, 7)}).`);
