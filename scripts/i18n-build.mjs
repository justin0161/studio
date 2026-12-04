// Turns translator work files into public/i18n/<lang>.json.
// Work files are lines of "<catalog index>|<translation>" against a snapshot
// of the catalog, so translations never get attached to the wrong text.
// Usage: node scripts/i18n-build.mjs <workDir> <lang>
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [dir, lang] = process.argv.slice(2);
if (!dir || !lang) { console.error("usage: i18n-build.mjs <workDir> <lang>"); process.exit(1); }
const snapshot = JSON.parse(readFileSync(join(dir, "catalog.snapshot.json"), "utf8"));
const holes = (s) => new Set([...s.matchAll(/\{(\d+)\}/g)].map((m) => m[1]));
const subset = (a, b) => [...a].every((h) => b.has(h));
const outFile = new URL(`../public/i18n/${lang}.json`, import.meta.url).pathname;
const dict = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};
let added = 0;
const problems = [];
for (const f of readdirSync(dir).filter((f) => f.startsWith(`${lang}.`) && f.endsWith(".txt")).sort()) {
  for (const line of readFileSync(join(dir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const m = /^(\d+)\|(.+)$/.exec(line);
    if (!m) { problems.push(`${f}: bad line: ${line.slice(0, 60)}`); continue; }
    const src = snapshot[Number(m[1])];
    const out = m[2].trim();
    if (src === undefined) { problems.push(`${f}: no catalog entry ${m[1]}`); continue; }
    if (!subset(holes(out), holes(src))) { problems.push(`${f}: ${m[1]} placeholders differ: ${src} → ${out}`); continue; }
    dict[src] = out;
    added++;
  }
}
const current = JSON.parse(readFileSync(new URL("../src/i18n/catalog.json", import.meta.url).pathname, "utf8"));
const known = new Set(current);
const sorted = Object.fromEntries(Object.keys(dict).filter((k) => known.has(k)).sort().map((k) => [k, dict[k]]));
writeFileSync(outFile, JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"') + "\n");
const missing = current.filter((s) => !(s in sorted));
console.log(`${lang}: ${added} lines read, ${Object.keys(sorted).length}/${current.length} translated, ${missing.length} missing`);
problems.slice(0, 20).forEach((p) => console.log("  !", p));
