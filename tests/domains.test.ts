import { describe, expect, it } from "vitest";
import { parseOldHosts, appHref, isMarketingPath, marketingHref, parseBaseUrl, pressHref, requestOrigin, resolveDomains, resolvePress, routeForHost } from "@/lib/domains";

const d = resolveDomains("https://example.com", "https://app.example.com")!;

const redirectOf = (x: ReturnType<typeof routeForHost>) => (x && "redirect" in x ? x.redirect : undefined);

describe("domain settings", () => {
  it("accepts plain https origins and drops trailing slashes", () => {
    expect(parseBaseUrl("https://example.com/")?.origin).toBe("https://example.com");
    expect(parseBaseUrl("  https://app.example.com  ")?.host).toBe("app.example.com");
    expect(parseBaseUrl("http://localhost:3000")?.host).toBe("localhost:3000");
  });
  it("ignores anything that isn't a bare https address", () => {
    for (const bad of ["", "example.com", "http://example.com", "https://example.com/app", "https://u:p@example.com", "https://example.com?x=1", "javascript:alert(1)"]) {
      expect(parseBaseUrl(bad)).toBeNull();
    }
  });
  it("stays on one address unless both are set and different", () => {
    expect(resolveDomains(undefined, "https://app.example.com")).toBeNull();
    expect(resolveDomains("https://example.com", "")).toBeNull();
    expect(resolveDomains("https://example.com", "https://example.com/")).toBeNull();
    expect(d).not.toBeNull();
  });
});

describe("links", () => {
  it("are relative on one address and absolute when split", () => {
    expect(appHref("/app/create", null)).toBe("/app/create");
    expect(appHref("/app/create?prompt=x", d)).toBe("https://app.example.com/app/create?prompt=x");
    expect(marketingHref("/about", null)).toBe("/about");
    expect(marketingHref("/enterprise", d)).toBe("https://example.com/enterprise");
  });
  it("know which pages are marketing pages", () => {
    expect(isMarketingPath("/")).toBe(true);
    expect(isMarketingPath("/about")).toBe(true);
    expect(isMarketingPath("/enterprise")).toBe(true);
    expect(isMarketingPath("/app")).toBe(false);
    expect(isMarketingPath("/aboutus")).toBe(false);
    expect(isMarketingPath("/s/bakery")).toBe(false);
    expect(isMarketingPath("/admin/command")).toBe(true);
    expect(isMarketingPath("/admin")).toBe(false);
  });
});

describe("routing by address", () => {
  it("does nothing on one address", () => {
    expect(routeForHost("example.com", "/app", "", null)).toBeNull();
  });
  it("keeps marketing pages, files and APIs on the marketing address", () => {
    for (const p of ["/", "/about", "/enterprise", "/api/track"]) expect(routeForHost("example.com", p, "", d)).toBeNull();
  });
  it("sends app pages from the marketing address to the app address, keeping the query", () => {
    expect(routeForHost("example.com", "/app/create", "?prompt=a%20bakery", d)).toEqual({ redirect: "https://app.example.com/app/create?prompt=a%20bakery", status: 308 });
    expect(redirectOf(routeForHost("EXAMPLE.COM", "/login", "", d))).toBe("https://app.example.com/login");
    expect(redirectOf(routeForHost("example.com", "/s/crumb-co/shop", "", d))).toBe("https://app.example.com/s/crumb-co/shop");
  });
  it("opens the dashboard at the app address's root and sends marketing pages home", () => {
    expect(routeForHost("app.example.com", "/", "", d)).toEqual({ redirect: "https://app.example.com/app", status: 307 });
    expect(routeForHost("app.example.com", "/about", "", d)).toEqual({ redirect: "https://example.com/about", status: 308 });
    expect(routeForHost("app.example.com", "/app/apps", "", d)).toBeNull();
    expect(routeForHost("app.example.com", "/s/crumb-co", "", d)).toBeNull();
  });
  it("leaves other addresses (like preview deployments) alone", () => {
    expect(routeForHost("my-preview.vercel.app", "/app", "", d)).toBeNull();
    expect(routeForHost("my-preview.vercel.app", "/", "", d)).toBeNull();
  });
});

describe("redirect origin", () => {
  it("trusts only the configured addresses from the Host header", () => {
    expect(requestOrigin("app.example.com", "http://localhost:3000", d)).toBe("https://app.example.com");
    expect(requestOrigin("example.com, proxy", "http://localhost:3000", d)).toBe("https://example.com");
    expect(requestOrigin("evil.test", "http://localhost:3000", d)).toBe("http://localhost:3000");
    expect(requestOrigin("app.example.com", "http://localhost:3000", null)).toBe("http://localhost:3000");
  });
});

describe("press address", () => {
  const d = resolveDomains("https://example.com", "https://app.example.com")!;
  const press = resolvePress("https://press.example.com", d)!;
  it("is only used when it differs from the other two", () => {
    expect(resolvePress("https://example.com", d)).toBeNull();
    expect(resolvePress("", d)).toBeNull();
    expect(resolvePress("https://press.example.com", null)).toBeNull();
  });
  it("serves the press pages from its root", () => {
    expect(routeForHost("press.example.com", "/", "", d, press)).toEqual({ rewrite: "/press" });
    expect(routeForHost("press.example.com", "/some-story", "?a=1", d, press)).toEqual({ rewrite: "/press/some-story?a=1" });
    expect(routeForHost("press.example.com", "/press/some-story", "", d, press)).toEqual({ redirect: "https://press.example.com/some-story", status: 308 });
    expect(routeForHost("press.example.com", "/api/visit", "", d, press)).toBeNull();
  });
  it("sends /press on the other addresses to the press address", () => {
    expect(routeForHost("example.com", "/press", "", d, press)).toEqual({ redirect: "https://press.example.com/", status: 308 });
    expect(routeForHost("app.example.com", "/press/x", "", d, press)).toEqual({ redirect: "https://press.example.com/x", status: 308 });
    expect(routeForHost("example.com", "/pressure", "", d, press)).toEqual({ redirect: "https://app.example.com/pressure", status: 308 });
  });
  it("builds links", () => {
    expect(pressHref("", press, d)).toBe("https://press.example.com/");
    expect(pressHref("x", press, d)).toBe("https://press.example.com/x");
    expect(pressHref("x", null, d)).toBe("https://example.com/press/x");
    expect(pressHref("", null, null)).toBe("/press");
  });
});

describe("moving to new addresses", () => {
  const d = resolveDomains("https://maxxe.co.uk", "https://app.maxxe.co.uk");
  const old = parseOldHosts("caspastudio.com, app.caspastudio.com, not a host");
  it("reads the old hosts list", () => {
    expect(old).toEqual(["caspastudio.com", "app.caspastudio.com"]);
  });
  it("forwards old addresses to the new ones, keeping the page", () => {
    expect(redirectOf(routeForHost("caspastudio.com", "/about", "", d, null, null, old))).toBe("https://maxxe.co.uk/about");
    expect(redirectOf(routeForHost("caspastudio.com", "/app/leads", "?x=1", d, null, null, old))).toBe("https://app.maxxe.co.uk/app/leads?x=1");
    expect(redirectOf(routeForHost("app.caspastudio.com", "/login", "", d, null, null, old))).toBe("https://app.maxxe.co.uk/login");
  });
  it("sends www to the bare address", () => {
    expect(redirectOf(routeForHost("www.maxxe.co.uk", "/", "", d, null, null, []))).toBe("https://maxxe.co.uk/");
  });
});
