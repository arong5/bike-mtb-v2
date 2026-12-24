// Reference-matched capture: 1234 x 680 px, orthographic, same field of view as
// the reference crop, so the two images can be compared pixel to pixel.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire("C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/");
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars"],
});
const page = await browser.newPage({ viewport: { width: 1234, height: 680 }, deviceScaleFactor: 1 });
const problems = [];
page.on("pageerror", (e) => problems.push(String(e)));
await page.goto(pathToFileURL(join(root, "preview/bike-inspector.html")).href, { waitUntil: "load" });
await page.waitForFunction(() => window.__bike && window.__bike.ready === true, null, { timeout: 120000 });

await page.evaluate(() => {
  document.body.classList.add("capture");
  window.dispatchEvent(new Event("resize"));
});
await page.waitForTimeout(600);
await page.evaluate(() => window.__bike.setReferenceMatch(true));
await page.waitForTimeout(1200);

await mkdir(join(root, "renders"), { recursive: true });
await page.screenshot({ path: join(root, "renders/reference-match.png"), timeout: 120000 });
await browser.close();
console.log(JSON.stringify({ out: "renders/reference-match.png", problems }));
