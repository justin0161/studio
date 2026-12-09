import { describe, expect, it } from "vitest";
import { appHref, isMarketingPath, marketingHref, parseBaseUrl, requestOrigin, resolveDomains, routeForHost } from "@/lib/domains";

const d = resolveDomains("https://example.com", "https://app.example.com")!;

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
    expect(routeForHost("EXAMPLE.COM", "/login", "", d)?.redirect).toBe("https://app.example.com/login");
    expect(routeForHost("example.com", "/s/crumb-co/shop", "", d)?.redirect).toBe("https://app.example.com/s/crumb-co/shop");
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
