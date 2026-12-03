// Visual QA for generated websites.
//
// Generates sites for a range of business types, opens every page in a real
// browser at phone and desktop widths, and checks what a person would notice:
// broken or missing photos, sideways scrolling, text or buttons spilling out of
// their boxes, a crowded header and console errors.
//
// Usage: start the dev server (npm run dev), then: npm run qa:sites
// Options: QA_URL=http://localhost:3000  QA_SHOTS=1 (save screenshots to qa-output/)
//          QA_TEMPLATES=1 checks every library template instead (QA_TEMPLATES=id1|id2 for some)

import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

// Playwright isn't a project dependency; use the copy installed on this machine (npm i -D playwright to add it).
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.QA_URL ?? "http://localhost:3000";
const SHOTS = process.env.QA_SHOTS === "1";
const PROMPTS = (process.env.QA_PROMPTS?.split("|")) ?? [
  "A bakery in Brighton that sells sourdough and celebration cakes",
  "Independent coffee shop with brunch in Bath",
  "Boutique hotel in York with 12 rooms",
  "A barbershop in Glasgow doing skin fades and hot towel shaves",
  "Reformer Pilates and yoga studio in Clapham",
  "Family dentist offering Invisalign in Leeds",
  "Chartered accountants for small businesses in Birmingham",
  "Wedding photographer based in the Cotswolds",
  "Emergency plumber and boiler engineer in Cardiff",
  "Garden design and landscaping in Kent with a portfolio",
  "Happy Paws dog grooming salon in Leeds",
  "Luxury black and gold cocktail bar in London",
];
const VIEWPORTS = [{ name: "phone", width: 390, height: 844 }, { name: "desktop", width: 1440, height: 900 }];

const TEMPLATES = process.env.QA_TEMPLATES;
const templateIds = async () => {
  if (TEMPLATES && TEMPLATES !== "1") return TEMPLATES.split("|");
  const src = (await import("node:fs")).readFileSync(new URL("../src/lib/site/templates.ts", import.meta.url), "utf8");
  return [...src.matchAll(/^  t\("([\w-]+)"/gm)].map((m) => m[1]);
};
const ITEMS = TEMPLATES ? await templateIds() : PROMPTS;
const url = (p, page = "") => `${BASE}/dev/render?${TEMPLATES ? "t" : "p"}=${encodeURIComponent(p)}${page ? `&page=${page}` : ""}`;

async function inspect(page) {
  // Scroll through the page so lazy-loaded images load, then wait for them.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => Promise.all([...document.images].map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 8000); }))));

  return page.evaluate(() => {
    const problems = [];
    const label = (el) => (el.textContent || el.getAttribute("alt") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 50);
    const vw = document.documentElement.clientWidth;

    if (document.documentElement.scrollWidth > vw + 1) problems.push(`Page scrolls sideways (${document.documentElement.scrollWidth}px wide in a ${vw}px window)`);

    const imgs = [...document.querySelectorAll("main img")];
    const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0);
    if (broken.length) problems.push(`${broken.length} image(s) failed to load: ${broken.slice(0, 2).map((i) => i.src.slice(0, 80)).join(", ")}`);
    const srcs = imgs.map((i) => i.currentSrc.split("?")[0]);
    const dupes = srcs.filter((s, i) => srcs.indexOf(s) !== i);
    if (dupes.length) problems.push(`Same photo shown twice on the page`);
    for (const i of imgs) {
      const r = i.getBoundingClientRect();
      if (i.complete && i.naturalWidth && r.width > 40 && r.height > 40 && getComputedStyle(i).objectFit !== "cover") problems.push(`Image may be stretched (not cropped to fit): ${i.src.slice(0, 60)}`);
    }

    for (const el of document.querySelectorAll("h1, h2, h3, p, li, a, button, dt, dd, span")) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || el.closest("details:not([open])")) continue;
      if (el.scrollWidth > el.clientWidth + 2 && cs.overflow === "visible" && cs.display !== "inline" && !cs.textOverflow.includes("ellipsis")) problems.push(`Text spills out of its box: “${label(el)}”`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 1 || r.left < -1) && !el.closest("[aria-hidden], .s-marquee")) problems.push(`Element runs off screen: “${label(el)}”`);
    }

    for (const b of document.querySelectorAll("main a[class*='rounded'], header a[class*='rounded'], main button")) {
      const r = b.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(b).lineHeight) || 20;
      if (r.width && r.height > lh * 2 + 40) problems.push(`Button label wraps onto several lines: “${label(b)}”`);
    }

    const header = document.querySelector("header");
    if (header) {
      const inner = header.firstElementChild;
      if (inner && inner.scrollWidth > inner.clientWidth + 1) problems.push("Header content doesn't fit");
      const brand = inner?.firstElementChild?.getBoundingClientRect();
      const nav = header.querySelector("nav");
      if (brand && nav && getComputedStyle(nav).display !== "none") {
        const n = nav.getBoundingClientRect();
        if (n.left < brand.right + 12) problems.push("Menu crowds the business name");
        if ([...nav.children].some((c) => c.getBoundingClientRect().height > 56)) problems.push("Menu items wrap onto two lines");
      }
    }

    for (const h of document.querySelectorAll("h1, h2")) {
      if (!h.textContent.trim()) problems.push("Empty heading");
    }
    return problems;
  });
}

const browser = await chromium.launch();
let failures = 0, checked = 0;
if (SHOTS) mkdirSync("qa-output", { recursive: true });

for (const prompt of ITEMS) {
  const ctx = await browser.newContext({ viewport: VIEWPORTS[1] });
  const probe = await ctx.newPage();
  const res = await probe.goto(url(prompt), { waitUntil: "domcontentloaded" });
  if (!res || res.status() !== 200) { console.error(`✗ ${prompt}: render route returned ${res?.status()} (is the dev server running at ${BASE}?)`); process.exit(2); }
  // Discover every page from the footer menu.
  const slugs = ["", ...await probe.$$eval("footer a[href^='/dev/render/']", (as) => [...new Set(as.map((a) => a.getAttribute("href").replace("/dev/render/", "")))])];
  // One-page sites: every jump link must land on a section that exists.
  const missing = await probe.$$eval("a[href^='#']", (as) => as.map((a) => a.getAttribute("href")).filter((h) => h.length > 1 && !document.getElementById(h.slice(1))));
  if (missing.length) { failures++; console.log(`✗ ${prompt} › jump links to missing sections: ${[...new Set(missing)].join(", ")}`); }
  await ctx.close();

  for (const vp of VIEWPORTS) {
    const c = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await c.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    for (const slug of slugs) {
      await page.goto(url(prompt, slug), { waitUntil: "domcontentloaded" });
      const problems = [...new Set(await inspect(page))];
      if (errors.length) problems.push(...errors.splice(0).map((e) => `Console error: ${e}`));
      checked++;
      const where = `${prompt.slice(0, 48)} › ${slug || "home"} @ ${vp.name}`;
      if (problems.length) { failures++; console.log(`✗ ${where}`); problems.slice(0, 8).forEach((p) => console.log(`    - ${p}`)); }
      else console.log(`✓ ${where}`);
      if (SHOTS) await page.screenshot({ path: `qa-output/${prompt.slice(0, 30).replace(/\W+/g, "-")}-${slug || "home"}-${vp.name}.png`, fullPage: true });
    }
    await c.close();
  }
}
await browser.close();
console.log(`\n${checked - failures}/${checked} pages passed visual QA.`);
process.exit(failures ? 1 : 0);
