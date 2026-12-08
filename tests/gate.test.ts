import { describe, expect, it } from "vitest";
import { resolveDomains } from "@/lib/domains";
import { gateCookieDomain, gateOpenPath, gateToken, safeNext } from "@/lib/gate";

const d = resolveDomains("https://example.com", "https://app.example.com")!;

describe("site password lock", () => {
  it("stores a hash, never the password", async () => {
    const t = await gateToken("hunter2");
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    expect(t).not.toContain("hunter2");
    expect(await gateToken("hunter2")).toBe(t);
    expect(await gateToken("hunter3")).not.toBe(t);
  });
  it("only returns visitors to paths on this site", () => {
    expect(safeNext("/app/create?prompt=x")).toBe("/app/create?prompt=x");
    expect(safeNext("https://evil.test")).toBe("/");
    expect(safeNext("//evil.test")).toBe("/");
    expect(safeNext("/\\evil.test")).toBe("/");
    expect(safeNext("/gate")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
  });
  it("keeps the lock screen reachable", () => {
    expect(gateOpenPath("/gate")).toBe(true);
    expect(gateOpenPath("/gate/unlock")).toBe(true);
    expect(gateOpenPath("/gateway")).toBe(false);
    expect(gateOpenPath("/app")).toBe(false);
  });
  it("shares the cookie between the homepage and its app subdomain only", () => {
    expect(gateCookieDomain("example.com", d)).toBe("example.com");
    expect(gateCookieDomain("app.example.com", d)).toBe("example.com");
    expect(gateCookieDomain("my-preview.vercel.app", d)).toBeUndefined();
    expect(gateCookieDomain("example.com", null)).toBeUndefined();
    expect(gateCookieDomain("example.com", resolveDomains("https://example.com", "https://other.test"))).toBeUndefined();
  });
});
