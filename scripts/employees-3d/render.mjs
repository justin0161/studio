// Renders the AI team to images in public/employees (run: node scripts/employees-3d/render.mjs).
// Optional: --only=ivy,rex   --out=some/folder (writes full-size PNGs there instead, for checking)
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import sharp from "sharp";

// Playwright may be installed globally rather than in this project.
const { chromium } = createRequire(import.meta.url)("playwright");

const root = resolve(fileURLToPath(import.meta.url), "../../..");
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const ids = (args.only ?? "caspa,pip,bruno,millie,ziggy,dot,ace,penny,maxxe,scout,quinn,poppy").split(",");
const ALLOWED = ["/node_modules/three/", "/scripts/employees-3d/"];

const page = `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
</head><body style="margin:0;background:transparent"><script type="module">
import { render, ACTS } from "/scripts/employees-3d/scene.js";
window.renderOne = (id, blink, act) => render(id, { blink, act });
window.frames = (id) => (ACTS[id]?.arms2 ? 2 : ACTS[id] ? 1 : 0);
window.ready = true;
</script></body></html>`;

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(page); }
  if (!ALLOWED.some((p) => path.startsWith(p)) || path.includes("..")) { res.writeHead(404); return res.end(); }
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { "content-type": extname(path) === ".js" ? "text/javascript" : "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const tab = await browser.newPage();
tab.on("pageerror", (e) => console.error("page error:", e.message));
tab.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
await tab.goto(`http://127.0.0.1:${port}/`);
await tab.waitForFunction(() => window.ready === true, null, { timeout: 60000 });

const outDir = args.out ? resolve(args.out) : join(root, "public/employees");
await mkdir(outDir, { recursive: true });
for (const id of ids) {
  // resting, blinking, then the hover action (one frame, or two for a wave)
  const acts = await tab.evaluate((i) => window.frames(i), id);
  const frames = [[false, 0, ""], [true, 0, "-blink"], ...Array.from({ length: acts }, (_, k) => [false, k + 1, k ? `-act${k + 1}` : "-act"])];
  for (const [blink, act, suffix] of frames) {
    const url = await tab.evaluate(([i, b, a]) => window.renderOne(i, b, a), [id, blink, act]);
    const png = Buffer.from(url.split(",")[1], "base64");
    const name = `${id}${suffix}`;
    if (args.out) await writeFile(join(outDir, `${name}.png`), png);
    else await sharp(png).resize(480, 480).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(join(outDir, `${name}.webp`));
    console.log("rendered", name);
  }
}
await browser.close();
server.close();
