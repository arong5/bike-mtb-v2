// Capture the inspector UI itself: the parts panel, a selected part, and the
// exploded layout. These are the deliverable's proof that detail is reachable.
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire("C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/");
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 950 }, deviceScaleFactor: 1 });
const problems = [];
page.on("pageerror", (e) => problems.push(String(e)));
page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
await page.goto(pathToFileURL(join(root, "preview/bike-inspector.html")).href, { waitUntil: "load" });
await page.waitForFunction(() => window.__bike && window.__bike.ready === true, null, { timeout: 120000 });
await page.waitForTimeout(900);

// 1. UI with a selected part, framed on the drivetrain
await page.evaluate(() => {
  window.__bike.setView("threequarter");
  window.__bike.snapCamera();
  window.__bike.select("chainring");
});
await page.waitForTimeout(900);
await page.screenshot({ path: join(root, "renders/ui-inspector.png"), timeout: 120000 });

// 2. exploded layout, whole bike
await page.evaluate(() => {
  window.__bike.setView("side");
  window.__bike.explodeTo(0.55);
  window.__bike.snapCamera();
  document.querySelector("[data-view='side']").click();
});
await page.waitForTimeout(1200);
await page.screenshot({ path: join(root, "renders/ui-explode.png"), timeout: 120000 });

const info = await page.evaluate(() => ({
  parts: window.__bike.runtime.parts.length,
  groups: window.__bike.runtime.destructionGroups,
  selected: window.__bike.selected && window.__bike.selected.name,
  listRows: document.querySelectorAll("#parts .row").length,
}));
await browser.close();
console.log(JSON.stringify({ info, problems: problems.slice(0, 8) }, null, 1));
