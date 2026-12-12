import { describe, expect, it } from "vitest";
import { bareHost, fromConnectedSite, hasSnippet, installSnippet, normaliseSiteUrl, siteHost } from "@/lib/connect";
import { gateOpenPath } from "@/lib/gate";

const ID = "1280b4ae-4ef8-47cc-8da4-b4f1890a585e";

describe("connected websites", () => {
  it("turns what the owner typed into a home page address", () => {
    expect(normaliseSiteUrl("example.com")).toBe("https://example.com/");
    expect(normaliseSiteUrl(" https://WWW.Example.com/about?x=1 ")).toBe("https://www.example.com/");
    expect(normaliseSiteUrl("http://shop.example.co.uk/")).toBe("http://shop.example.co.uk/");
    expect(normaliseSiteUrl("not a website")).toBeNull();
    expect(normaliseSiteUrl("localhost")).toBeNull();
    expect(normaliseSiteUrl("ftp://example.com")).toBeNull();
    expect(normaliseSiteUrl("https://user:pw@example.com")).toBeNull();
    expect(normaliseSiteUrl("")).toBeNull();
  });

  it("treats www and the bare domain as the same website", () => {
    expect(bareHost("WWW.example.com")).toBe("example.com");
    expect(siteHost("https://www.example.com/")).toBe("example.com");
    expect(siteHost(null)).toBe("");
    expect(fromConnectedSite("https://www.example.com", "https://example.com/")).toBe(true);
    expect(fromConnectedSite("https://example.com", "https://www.example.com/")).toBe(true);
    expect(fromConnectedSite("https://evil-example.com", "https://example.com/")).toBe(false);
    expect(fromConnectedSite("https://example.com.evil.io", "https://example.com/")).toBe(false);
    expect(fromConnectedSite(null, "https://example.com/")).toBe(false);
  });

  it("makes the install code, with or without the message button", () => {
    expect(installSnippet("https://app.caspastudio.com/", ID, { button: false })).toBe(`<script async src="https://app.caspastudio.com/connect.js" data-site="${ID}"></script>`);
    const withButton = installSnippet("https://app.caspastudio.com", ID, { button: true, label: 'Ask "us" <b>' });
    expect(withButton).toContain('data-button="on"');
    expect(withButton).toContain('data-label="Ask us b"');
  });

  it("finds the install code on a page, and only this website's code", () => {
    const code = installSnippet("https://app.caspastudio.com", ID, { button: true });
    expect(hasSnippet(`<html><head>${code}</head></html>`, ID)).toBe(true);
    expect(hasSnippet(`<script src='https://app.caspastudio.com/connect.js' data-site='${ID}' async></script>`, ID)).toBe(true);
    expect(hasSnippet(`<script src="https://app.caspastudio.com/connect.js" data-site="${ID.replace("1", "2")}"></script>`, ID)).toBe(false);
    expect(hasSnippet(`<p>data-site="${ID}"</p>`, ID)).toBe(false);
    expect(hasSnippet(`<script src="/connect.js" data-site="${ID}0"></script>`, ID)).toBe(false);
    expect(hasSnippet("anything", "not-an-id")).toBe(false);
  });

  it("keeps the install code working while the password gate is on", () => {
    expect(gateOpenPath("/connect.js")).toBe(true);
    expect(gateOpenPath("/api/connect/hit")).toBe(true);
    expect(gateOpenPath("/api/connect/enquiry")).toBe(true);
    expect(gateOpenPath("/api/forms")).toBe(false);
  });
});
