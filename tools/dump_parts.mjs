// Dump the built model's part table. The spec of record is generated FROM this
// dump, so the spec can never describe parts the factory does not build.
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire("C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/");
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
await page.goto(pathToFileURL(join(root, "preview/bike-inspector.html")).href, { waitUntil: "load" });
await page.waitForFunction(() => window.__bike && window.__bike.ready === true, null, { timeout: 120000 });

const dump = await page.evaluate(() => {
  const bike = window.__bike.bike;
  const rt = bike.userData.sculptRuntime;
  const box = new window.THREE.Box3().setFromObject(bike);
  return {
    stats: rt.stats,
    dimensions: rt.dimensions,
    sockets: rt.sockets,
    bounds: { min: box.min.toArray(), max: box.max.toArray() },
    parts: rt.parts,
  };
});
await browser.close();
await writeFile(join(root, "intake/parts-authority.json"), JSON.stringify(dump, null, 2), "utf8");
console.log(JSON.stringify({ parts: dump.parts.length, stats: dump.stats, bounds: dump.bounds }));
