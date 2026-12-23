import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RESERVED_SITE_NAMES, isAllowedSiteName, resolveDomains, resolveSitesDomain, routeForHost, siteAddress, siteHref, siteNameFromHost, siteUrl } from "@/lib/domains";

const sites = resolveSitesDomain("caspa.website")!;
const d = resolveDomains("https://caspastudio.com", "https://app.caspastudio.com");

describe("resolveSitesDomain", () => {
  it("accepts a bare domain or an https address", () => {
    expect(sites).toEqual({ host: "caspa.website", protocol: "https:" });
    expect(resolveSitesDomain("https://Caspa.Website/")).toEqual({ host: "caspa.website", protocol: "https:" });
    expect(resolveSitesDomain("caspa.localhost:3100")).toEqual({ host: "caspa.localhost:3100", protocol: "http:" });
  });
  it("refuses junk, plain http and the app's own addresses", () => {
    for (const bad of ["", "not a domain", "http://caspa.website", "caspa", "caspa.website/path", "*.caspa.website"]) expect(resolveSitesDomain(bad)).toBeNull();
    expect(resolveSitesDomain("app.caspastudio.com", d)).toBeNull();
  });
});

describe("website names", () => {
  it("allows normal names and refuses reserved or odd ones", () => {
    expect(isAllowedSiteName("kiln-coffee")).toBe(true);
    for (const bad of ["www", "app", "admin", "xn--abc", "-abc", "ab", "a".repeat(49), "Kiln"]) expect(isAllowedSiteName(bad)).toBe(false);
  });
  it("reads the website name from its address", () => {
    expect(siteNameFromHost("kiln-coffee.caspa.website", sites)).toBe("kiln-coffee");
    expect(siteNameFromHost("KILN-COFFEE.caspa.website", sites)).toBe("kiln-coffee");
    expect(siteNameFromHost("app.caspa.website", sites)).toBe("");
    expect(siteNameFromHost("a.b.caspa.website", sites)).toBe("");
    expect(siteNameFromHost("www.caspa.website", sites)).toBeNull();
    expect(siteNameFromHost("caspa.website", sites)).toBeNull();
    expect(siteNameFromHost("evilcaspa.website", sites)).toBeNull();
    expect(siteNameFromHost("kiln.caspastudio.com", sites)).toBeNull();
    expect(siteNameFromHost("kiln-coffee.caspa.website", null)).toBeNull();
  });
  it("builds links for both setups", () => {
    expect(siteHref("kiln", "", sites)).toBe("https://kiln.caspa.website");
    expect(siteHref("kiln", "/menu", sites)).toBe("https://kiln.caspa.website/menu");
    expect(siteHref("kiln", "", null)).toBe("/s/kiln");
    expect(siteHref("kiln", "menu", null)).toBe("/s/kiln/menu");
    expect(siteUrl("kiln", "https://app.caspastudio.com", "", null)).toBe("https://app.caspastudio.com/s/kiln");
    expect(siteUrl("kiln", "https://app.caspastudio.com", "", sites)).toBe("https://kiln.caspa.website");
    expect(siteAddress("kiln", sites)).toBe("kiln.caspa.website");
    expect(siteAddress("kiln", null)).toBe("/s/kiln");
  });
  it("matches the reserved list in the database", () => {
    // The newest migration that defines the check holds the current list.
    const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().reverse();
    const sql = files.map((f) => readFileSync(`supabase/migrations/${f}`, "utf8")).find((t) => t.includes("function private.check_site_name()"))!;
    const list = sql.match(/array\[(.*?)\]::text\[\]/)![1];
    const inSql = new Set([...list.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]));
    expect(inSql).toEqual(new Set(RESERVED_SITE_NAMES));
  });
});

describe("routing customer websites", () => {
  const route = (host: string, path: string, search = "") => routeForHost(host, path, search, d, null, sites);
  it("shows the website's pages from its own address", () => {
    expect(route("kiln.caspa.website", "/")).toEqual({ rewrite: "/s/kiln" });
    expect(route("kiln.caspa.website", "/menu", "?a=1")).toEqual({ rewrite: "/s/kiln/menu?a=1" });
    expect(route("kiln.caspa.website", "/sitemap.xml")).toEqual({ rewrite: "/s/kiln/sitemap.xml" });
    expect(route("kiln.caspa.website", "/app")).toEqual({ rewrite: "/s/kiln/app" });
  });
  it("leaves the website's own requests to the API and build files alone", () => {
    expect(route("kiln.caspa.website", "/api/track")).toBeNull();
    expect(route("kiln.caspa.website", "/_next/static/x.js")).toBeNull();
  });
  it("sends reserved names to 'not found' and the bare domain to the homepage", () => {
    expect(route("admin.caspa.website", "/")).toEqual({ rewrite: "/s/-" });
    expect(route("caspa.website", "/")).toEqual({ redirect: "https://caspastudio.com/", status: 308 });
    expect(route("www.caspa.website", "/x")).toEqual({ redirect: "https://caspastudio.com/", status: 308 });
  });
  it("moves old /s/ links to the website's own address", () => {
    expect(route("app.caspastudio.com", "/s/kiln")).toEqual({ redirect: "https://kiln.caspa.website", status: 308 });
    expect(route("app.caspastudio.com", "/s/kiln/menu", "?x=1")).toEqual({ redirect: "https://kiln.caspa.website/menu?x=1", status: 308 });
    expect(route("caspastudio.com", "/s/kiln")).toEqual({ redirect: "https://kiln.caspa.website", status: 308 });
  });
  it("changes nothing when there's no websites domain", () => {
    expect(routeForHost("app.caspastudio.com", "/s/kiln", "", d, null, null)).toBeNull();
  });
});
