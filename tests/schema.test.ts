import { describe, expect, it } from "vitest";
import { normalizeDoc, safeColor, safeHref, safeImage } from "@/lib/site/schema";

describe("sanitisers", () => {
  it("blocks dangerous links", () => {
    expect(safeHref("javascript:alert(1)")).toBe("#");
    expect(safeHref(" JaVaScRiPt:alert(1)")).toBe("#");
    expect(safeHref("data:text/html,<script>")).toBe("#");
    expect(safeHref("vbscript:x")).toBe("#");
  });
  it("keeps safe links", () => {
    expect(safeHref("/contact")).toBe("/contact");
    expect(safeHref("https://example.com/a")).toBe("https://example.com/a");
    expect(safeHref("mailto:hi@example.com")).toBe("mailto:hi@example.com");
    expect(safeHref("tel:+441234567890")).toBe("tel:+441234567890");
  });
  it("only allows https images", () => {
    expect(safeImage("http://example.com/a.png")).toBe("");
    expect(safeImage("javascript:alert(1)")).toBe("");
    expect(safeImage("https://example.com/a.png")).toBe("https://example.com/a.png");
  });
  it("validates colours", () => {
    expect(safeColor("#ABCDEF", "#000000").toLowerCase()).toBe("#abcdef");
    expect(safeColor("red; background:url(x)", "#000000")).toBe("#000000");
  });
});

describe("normalizeDoc", () => {
  it("produces a valid document from garbage", () => {
    const doc = normalizeDoc({ pages: "nope", theme: 5 });
    expect(doc.version).toBe(1);
    expect(doc.pages.length).toBeGreaterThan(0);
    expect(doc.pages[0].slug).toBe("");
  });
  it("drops unknown section types and strips unsafe values", () => {
    const doc = normalizeDoc({
      brand: { name: "Acme", logoUrl: "javascript:alert(1)" },
      pages: [{ id: "p1", slug: "", title: "Home", sections: [
        { id: "a", type: "script", props: {} },
        { id: "b", type: "cta", props: { heading: "<img src=x onerror=alert(1)>", button: { label: "Go", href: "javascript:alert(1)" } } },
      ] }],
    });
    expect(doc.brand.logoUrl).toBe("");
    const secs = doc.pages[0].sections;
    expect(secs).toHaveLength(1);
    expect(secs[0].type).toBe("cta");
    const props = secs[0].props as { heading: string; button: { href: string } };
    expect(props.button.href).toBe("#");
    // Text is kept as plain text; React escapes it when rendering.
    expect(typeof props.heading).toBe("string");
  });
  it("ignores unknown fields", () => {
    const doc = normalizeDoc({ evil: "x", pages: [{ slug: "", title: "Home", sections: [], onload: "x" }] }) as unknown as Record<string, unknown>;
    expect(doc.evil).toBeUndefined();
    expect((doc.pages as Record<string, unknown>[])[0].onload).toBeUndefined();
  });
});
