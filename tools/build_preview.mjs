// Bundle the bike into ONE self-contained HTML file.
//
// three.cjs is a CommonJS bundle with no require() calls, so a two-line shim
// gives the browser a real `THREE` global. Every source file is a plain script,
// so the whole page runs from file:// with no server and no module loader —
// which is the difference between a deliverable the user can open in one click
// and one that needs a terminal.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SOURCES = [
  "src/lib/params.js",
  "src/lib/core.js",
  "src/lib/frame.js",
  "src/lib/wheels.js",
  "src/lib/drivetrain.js",
  "src/lib/brakes.js",
  "src/lib/cockpit.js",
  "src/model.js",
  "src/viewer.js",
];

const read = (p) => readFile(join(root, p), "utf8");

const three = await read("vendor/three/build/three.cjs");
if (/\brequire\s*\(/.test(three)) throw new Error("three.cjs unexpectedly contains require()");
if (three.includes("</script>")) throw new Error("three.cjs would break the inline script tag");

const parts = [];
parts.push('<script id="three-shim">window.exports = {}; window.module = { exports: window.exports };</script>');
parts.push('<script id="three-r169">\n' + three + "\n</script>");
parts.push("<script>window.THREE = window.module.exports;</script>");

for (const src of SOURCES) {
  const code = await read(src);
  if (code.includes("</script>")) throw new Error(`${src} contains a closing script tag`);
  parts.push(`<script data-src="${src}">\n${code}\n</script>`);
}

const template = await read("src/template.html");
if (!template.includes("<!--BUNDLE-->")) throw new Error("template is missing the <!--BUNDLE--> marker");
// NOTE: a function replacer, not a string one. three.cjs contains "$'" and "$&"
// sequences (it is full of regex source strings), and String.replace would expand
// them as replacement patterns — which silently truncates and corrupts the bundle.
const html = template.replace("<!--BUNDLE-->", () => parts.join("\n"));
await writeFile(join(root, "preview/bike-inspector.html"), html, "utf8");

const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(JSON.stringify({ out: "preview/bike-inspector.html", sizeKb: Number(kb), scripts: SOURCES.length + 1 }, null, 1));
