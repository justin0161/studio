import { describe, expect, it } from "vitest";
import { DRAFTS, PAGES, TOOL_PAGES } from "@/lib/content/registry";
import { QR_TOOL } from "@/lib/content/qr-tool";
import { TOOL_INFOS } from "@/lib/content/tool-infos";
import { industryPicks, LAUNCH_STAGES, LAUNCH_TOOLS, launchNeighbours, launchPath, SCHEMA_TYPE, INDUSTRY_ICON, industryPhrase } from "@/lib/tools/launch";
import { TOOL_INDUSTRIES } from "@/lib/tools/industries";
import { toolExamples } from "@/components/tools/launch/examples";
import type { Article } from "@/lib/content/types";

const ALL: Article[] = [...TOOL_PAGES, QR_TOOL];
const strip = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "");
const guideText = (a: Article) => [
  ...(a.summary ?? []),
  ...a.body.flatMap((b) => ("p" in b ? [b.p] : "h2" in b ? [b.h2] : "h3" in b ? [b.h3] : "tip" in b ? [b.tip] : "list" in b ? b.list : "steps" in b ? b.steps : "table" in b ? [...b.table.head, ...b.table.rows.flat()] : [])),
  ...(a.faq ?? []).flatMap((f) => [f.q, f.a]),
].map(strip).join(" ");
const words = (a: Article) => guideText(a).split(/\s+/).filter(Boolean).length;

describe("Business Launch Centre", () => {
  it("puts every free tool in the journey exactly once", () => {
    const slugs = LAUNCH_TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect([...slugs].sort()).toEqual(TOOL_INFOS.map((t) => t.slug).sort());
    for (const s of LAUNCH_STAGES) expect(LAUNCH_TOOLS.some((t) => t.stage === s.id)).toBe(true);
  });

  it("links every tool to real related tools, and to the steps either side", () => {
    for (const t of LAUNCH_TOOLS) {
      expect(t.related.length).toBeGreaterThanOrEqual(3);
      for (const r of t.related) { expect(r).not.toBe(t.slug); expect(LAUNCH_TOOLS.some((x) => x.slug === r)).toBe(true); }
    }
    expect(launchNeighbours(LAUNCH_TOOLS[0].slug).prev).toBeUndefined();
    expect(launchNeighbours(LAUNCH_TOOLS[1].slug).prev?.slug).toBe(LAUNCH_TOOLS[0].slug);
    expect(launchNeighbours(LAUNCH_TOOLS.at(-1)!.slug).next).toBeUndefined();
  });

  it("recommends five tools for every type of business, with pre-filled links only where supported", () => {
    for (const ind of TOOL_INDUSTRIES) {
      const picks = industryPicks(ind.id);
      expect(picks).toHaveLength(5);
      for (const p of picks) {
        expect(LAUNCH_TOOLS.some((t) => t.slug === p.slug)).toBe(true);
        expect(p.why.length).toBeGreaterThan(20);
        expect(p.href.includes("?for=")).toBe(!!LAUNCH_TOOLS.find((t) => t.slug === p.slug)?.prefill);
      }
      expect(SCHEMA_TYPE[ind.id]).toBeTruthy();
      expect(INDUSTRY_ICON[ind.id]).toBeTruthy();
      expect(industryPhrase(ind.id)).toMatch(/^[a-zé ]+$/);
    }
    expect(industryPicks("not-a-real-industry")).toEqual([]);
    expect(launchPath("logo-maker", "../evil")).toBe("/tools/logo-maker");
    expect(launchPath("logo-maker", "bakery")).toBe("/tools/logo-maker?for=bakery");
  });
});

describe("free tool pages", () => {
  it("have a unique search title, description and heading", () => {
    for (const key of ["seoTitle", "description", "title"] as const) {
      const v = ALL.map((a) => (a[key] ?? "").toLowerCase());
      expect(v.filter((x, i) => !x || v.indexOf(x) !== i)).toEqual([]);
    }
  });

  it("have search titles and descriptions that fit in results", () => {
    expect(ALL.filter((a) => (a.seoTitle ?? "").replace(/ \| Work Office App$/, "").length > 62).map((a) => a.slug)).toEqual([]);
    expect(ALL.filter((a) => a.description.length < 120 || a.description.length > 160).map((a) => `${a.slug} (${a.description.length})`)).toEqual([]);
  });

  it("have a useful guide of 500 to 1,000 words, with questions answered", () => {
    expect(ALL.filter((a) => words(a) < 500 || words(a) > 1000).map((a) => `${a.slug}: ${words(a)}`)).toEqual([]);
    expect(ALL.filter((a) => (a.faq?.length ?? 0) < 4).map((a) => a.slug)).toEqual([]);
    expect(ALL.filter((a) => a.body.filter((b) => "h2" in b).length < 3).map((a) => a.slug)).toEqual([]);
  });

  it("only link to pages that exist (drafts show as plain text until they go live)", () => {
    const known = new Set([...PAGES.keys(), ...DRAFTS.guides.map((g) => `/blog/${g.slug}`), ...DRAFTS.tools.map((t) => `/tools/${t.slug}`)]);
    const bad = ALL.flatMap((a) => [...JSON.stringify([a.body, a.faq, a.summary]).matchAll(/\]\((\/[^)\s#]*)/g)].map((m) => m[1]).filter((h) => !known.has(h)).map((h) => `${a.slug} -> ${h}`));
    expect(bad).toEqual([]);
    expect(QR_TOOL.related?.filter((r) => !known.has(r))).toEqual([]);
  });

  it("show real example results made by each tool", () => {
    for (const t of LAUNCH_TOOLS) {
      const ex = toolExamples(t.slug);
      expect(ex.length, t.slug).toBeGreaterThan(0);
      for (const e of ex) {
        const o = e.output;
        const n = o.kind === "code" ? o.code.length : o.items.length;
        expect(n, `${t.slug}: ${e.business}`).toBeGreaterThan(0);
        if (o.kind === "images") for (const i of o.items) { expect(i.src.startsWith("data:image/svg+xml")).toBe(true); expect(decodeURIComponent(i.src)).toContain("<path"); expect(decodeURIComponent(i.src)).not.toContain("<script"); }
        if (o.kind === "list") expect(new Set(o.items).size).toBe(o.items.length);
      }
    }
  });
});
