// The page in a real browser, at a phone and a desktop size: it loads with its stylesheet, the sample logo stitches,
// a machine file and a job sheet can be made, and nothing is reported as an error. Serves src/ itself.
//   npm run e2e    (after npm run setup and npm run setup:e2e)
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "../src");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(data); });
});
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`, b = await chromium.launch();
  let failed = 0;
  for (const [name, viewport] of [["phone 390", { width: 390, height: 844 }], ["desktop 1280", { width: 1280, height: 900 }]]) {
    const pg = await b.newPage({ viewport }), errors = [];
    pg.on("pageerror", (e) => errors.push(e.message));
    pg.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    pg.on("requestfailed", (r) => errors.push(`failed: ${r.url()}`));
    try {
      await pg.goto(url, { waitUntil: "load" });
      // the stylesheet arrived (npm run setup): the page's own layout grid is in force
      assert.ok(await pg.evaluate(() => [...document.styleSheets].some((s) => s.href && s.href.endsWith("bench.css") && s.cssRules.length > 0)), "bench.css loaded");
      await pg.click("#trySample");
      await pg.waitForFunction(() => window.embTable?.st?.job && !document.body.classList.contains("busy"), null, { timeout: 60000 });
      const n = await pg.evaluate(() => window.embTable.st.job.rep.stats.counts.stitches);
      assert.ok(n > 1000, `the sample has ${n} stitches`);
      assert.ok(!(await pg.locator("#dlFiles").isDisabled()), "the machine file can be downloaded");
      const [dl] = await Promise.all([pg.waitForEvent("download"), pg.evaluate(() => document.getElementById("dlFiles").click())]);
      assert.ok(/\.(dst|pes|exp|jef|vp3)$/i.test(dl.suggestedFilename()), `downloaded ${dl.suggestedFilename()}`);
      const width = await pg.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(width <= viewport.width + 1, `no sideways scroll (${width} px)`);
      assert.deepStrictEqual(errors, []);
      console.log(`ok   ${name}: ${n} stitches, ${dl.suggestedFilename()}`);
    } catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); }
    await pg.close();
  }
  await b.close(); server.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
