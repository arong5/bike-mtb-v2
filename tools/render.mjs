// Headless capture of the single-file inspector.
//
// Loads the bundle straight from disk (it needs no server), hides the UI chrome,
// drives the public __bike hook to a named view and writes one PNG per shot.
//
//   node tools/render.mjs renders "side:side,three:threequarter" 1400 1000
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire("C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/");
const { chromium } = require("playwright");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [, , outDirArg, shotsArg, wArg, hArg] = process.argv;
const outDir = resolve(root, outDirArg || "renders");
const width = Number(wArg || 1400);
const height = Number(hArg || 1000);
const shots = (shotsArg || "side:side")
  .split(",")
  .map((s) => {
    const [name, view, explode] = s.split(":");
    return { name, view: view || "side", explode: explode ? Number(explode) : 0 };
  });

const executablePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
]
  .filter(Boolean)
  .find((p) => existsSync(p));

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--force-device-scale-factor=2"],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.25 });
const problems = [];
page.on("console", (m) => {
  if (m.type() === "error") problems.push("console: " + m.text());
});
page.on("pageerror", (e) => problems.push("pageerror: " + String(e)));

const url = pathToFileURL(join(root, "preview/bike-inspector.html")).href;
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => window.__bike && window.__bike.ready === true, null, { timeout: 120000 });

// studio capture: canvas alone, white sweep, no UI chrome
await page.evaluate(() => document.body.classList.add("capture"));
await page.evaluate(() => window.dispatchEvent(new Event("resize")));
await page.waitForTimeout(800);

const written = [];
for (const shot of shots) {
  await page.evaluate(
    ({ view, explode }) => {
      window.__bike.setView(view);
      window.__bike.explodeTo(explode || 0);
      window.__bike.snapCamera();
    },
    { view: shot.view, explode: shot.explode }
  );
  await page.waitForTimeout(600);
  const file = join(outDir, `${shot.name}.png`);
  await page.screenshot({ path: file, timeout: 120000 });
  written.push({ shot: shot.name, view: shot.view, file });
}

const stats = await page.evaluate(() => window.__bike.runtime.stats);
await browser.close();
console.log(JSON.stringify({ written, stats, problems: problems.slice(0, 12) }, null, 1));
