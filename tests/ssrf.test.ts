import { describe, expect, it } from "vitest";
import { isPublicAddress, validateUrl } from "@/lib/import/safe-fetch";

describe("isPublicAddress", () => {
  it.each(["127.0.0.1", "10.0.0.5", "172.16.3.4", "192.168.1.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fc00::1", "fe80::1", "::ffff:127.0.0.1", "224.0.0.1", "255.255.255.255"])("rejects %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });
  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])("allows %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(true);
  });
  it("rejects nonsense", () => expect(isPublicAddress("not-an-ip")).toBe(false));
});

describe("validateUrl", () => {
  it("adds https to bare domains", () => expect(validateUrl("example.com").href).toBe("https://example.com/"));
  it.each(["file:///etc/passwd", "ftp://example.com", "http://localhost/", "http://127.0.0.1/", "http://169.254.169.254/latest/meta-data", "http://user:pass@example.com/", "http://example.com:8080/", "http://[::1]/", "http://intranet/", "http://printer.local/", "http://2130706433/"])("rejects %s", (u) => {
    expect(() => validateUrl(u)).toThrow();
  });
});
