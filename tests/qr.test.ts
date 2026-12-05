import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import { createRequire } from "node:module";
import { alignmentCentres, defaultStyle, normalizeQr, normalizeStyle, qrMatrix, qrPayload, qrSvg, styleWarnings, webLink, MAX_CODES, type QrKind } from "@/lib/apps/qr";

/** Draws the raw modules into a bitmap and reads it back the way a phone camera would. */
function decode(text: string) {
  const m = qrMatrix(text, "M");
  const scale = 6, quiet = 4, W = (m.size + quiet * 2) * scale;
  const px = new Uint8ClampedArray(W * W * 4).fill(255);
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
    if (!m.dark(x, y)) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * W + (x + quiet) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  return jsQR(px, W, W, { inversionAttempts: "dontInvert" })?.data;
}

const text = (kind: QrKind, f: Record<string, string>, base = "") => {
  const r = qrPayload(kind, f, base);
  if ("error" in r) throw new Error(r.error);
  return r.text;
};

describe("QR code content", () => {
  it("builds the right content for every kind", () => {
    expect(text("page", { page: "menu" }, "https://caspa.studio/s/cafe")).toBe("https://caspa.studio/s/cafe/menu");
    expect(text("page", {}, "https://caspa.studio/s/cafe")).toBe("https://caspa.studio/s/cafe");
    expect(text("url", { url: "example.com/menu" })).toBe("https://example.com/menu");
    expect(text("email", { to: "hi@example.com", subject: "Table for 2" })).toBe("mailto:hi@example.com?subject=Table%20for%202");
    expect(text("phone", { phone: "+44 161 496 0000" })).toBe("tel:+441614960000");
    expect(text("sms", { phone: "07700 900123", message: "Hi" })).toBe("SMSTO:07700900123:Hi");
    expect(text("wifi", { ssid: "Cafe; Guest", password: "a:b\\c", security: "WPA" })).toBe("WIFI:T:WPA;S:Cafe\\; Guest;P:a\\:b\\\\c;;");
    expect(text("wifi", { ssid: "Open", security: "nopass", hidden: "yes" })).toBe("WIFI:T:nopass;S:Open;H:true;;");
    const card = text("vcard", { first: "Sam", last: "Lee", org: "Lee, Lee & Co", phone: "+44 7700 900123", email: "sam@example.com", website: "example.com" });
    expect(card).toContain("N:Lee;Sam;;;");
    expect(card).toContain("ORG:Lee\\, Lee & Co");
    expect(card).toContain("URL:https://example.com/");
    expect(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0")).toBe(true);
  });

  it("explains what's missing instead of making a broken code", () => {
    expect(qrPayload("url", { url: "javascript:alert(1)" })).toHaveProperty("error");
    expect(qrPayload("url", { url: "not a link" })).toHaveProperty("error");
    expect(qrPayload("email", { to: "nope" })).toHaveProperty("error");
    expect(qrPayload("wifi", { ssid: "Home", security: "WPA" })).toHaveProperty("error");
    expect(qrPayload("page", { page: "menu" }, "")).toHaveProperty("error");
    expect(qrPayload("vcard", {})).toHaveProperty("error");
    expect(webLink("ftp://example.com")).toBeNull();
  });

  it("every kind decodes back to exactly what was put in", () => {
    const samples = [
      text("url", { url: "https://example.com/book?x=1&y=2" }),
      text("wifi", { ssid: "Café Guest", password: "p@ss;word", security: "WPA" }),
      text("vcard", { first: "Zoë", last: "O'Neil", org: "Bloom", phone: "+44 7700 900123", address: "1 High St, Leeds" }),
      text("sms", { phone: "+447700900123", message: "Book me in" }),
      "Plain words, with émojis 🙂 and symbols £€",
    ];
    for (const s of samples) expect(decode(s)).toBe(s);
  });

  it("refuses content that can't fit in one code", () => {
    expect(() => qrMatrix("x".repeat(5000), "H")).toThrow(/too much/i);
  });
});

describe("QR code design", () => {
  it("puts the alignment squares exactly where the QR standard does, for every version", () => {
    const lib = createRequire(import.meta.url)("qrcode/lib/core/alignment-pattern.js") as { getPositions: (v: number) => [number, number][] };
    for (let v = 1; v <= 40; v++) {
      const ours = alignmentCentres(17 + 4 * v).map(([x, y]) => `${y},${x}`).sort();
      const theirs = lib.getPositions(v).map(([r, c]) => `${r},${c}`).sort();
      expect(ours).toEqual(theirs);
    }
  });

  it("draws a standalone SVG with the chosen colours, gradient, logo and caption", () => {
    const svg = qrSvg("https://example.com", { ...defaultStyle(), fg2: "#db2777", caption: "Scan <me>", logo: "data:image/png;base64,iVBORw0KGgo=" }, { idPrefix: "t1", px: 512 });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('id="t1-g"');
    expect(svg).toContain("<image");
    expect(svg).toContain("Scan &lt;me&gt;");
    expect(svg).toContain('width="512"');
  });

  it("a logo always uses the strongest error correction", () => {
    expect(normalizeStyle({ level: "L", logo: "data:image/png;base64,AAAA" }).level).toBe("H");
    expect(normalizeStyle({ level: "L" }).level).toBe("L");
  });

  it("cleans saved settings", () => {
    const s = normalizeStyle({ fg: "red", bg: "transparent", margin: 99, logo: "https://evil.example/x.png", dots: "stars" });
    expect(s.fg).toBe("#111111");
    expect(s.bg).toBe("transparent");
    expect(s.margin).toBe(8);
    expect(s.logo).toBe("");
    expect(s.dots).toBe("rounded");
    const codes = Array.from({ length: 40 }, (_, i) => ({ id: `code-${i}`, name: `Code ${i}`, kind: "url", fields: { url: "example.com", junk: "x" }, style: {} }));
    const out = normalizeQr({ codes: [...codes, { id: "code-1" }] });
    expect(out.codes).toHaveLength(MAX_CODES);
    expect(out.codes[0].fields).toEqual({ url: "example.com" });
  });

  it("warns about designs phones struggle to read", () => {
    expect(styleWarnings(defaultStyle())).toEqual([]);
    expect(styleWarnings({ ...defaultStyle(), fg: "#ffffff", eye: "#ffffff", bg: "#111111" })[0]).toMatch(/lighter/);
    expect(styleWarnings({ ...defaultStyle(), fg: "#bbbbbb", eye: "#bbbbbb" })[0]).toMatch(/close together/);
  });
});
