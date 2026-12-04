import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compile, holes, sourceKey, translatable, translate, validTranslation, type Dict } from "@/i18n/engine";
import { BUNDLED, LANGUAGES, bootScript, isLanguage, isRtl, pickFromBrowser } from "@/i18n/languages";
import catalog from "@/i18n/catalog.json";

const root = path.resolve(__dirname, "..");
const readJson = (p: string) => JSON.parse(readFileSync(path.join(root, p), "utf8"));

describe("translation engine", () => {
  const c = compile({
    "Save": "Guardar",
    "Free": "Gratis",
    "{0} to go": "faltan {0}",
    "{0} plan": "Plan {0}",
    "Install on {0}": "Instalar en {0}",
    "{0} item{1}": "{0} elemento(s)",
  });

  it("matches exact text after collapsing whitespace", () => {
    expect(translate(c, "  Save\n")).toBe("Guardar");
    expect(translate(c, "Unknown")).toBeNull();
  });

  it("fills patterns, translating holes that are themselves known text", () => {
    expect(translate(c, "425 to go")).toBe("faltan 425");
    expect(translate(c, "Free plan")).toBe("Plan Gratis");
    expect(translate(c, "Install on Bloom & Co")).toBe("Instalar en Bloom & Co");
    expect(translate(c, "3 items")).toBe("3 elemento(s)");
    expect(translate(c, "1 item")).toBe("1 elemento(s)");
  });

  it("ignores text with no letters", () => {
    expect(translate(c, "42")).toBeNull();
  });

  it("only accepts translations that keep to the source's placeholders", () => {
    expect(validTranslation("{0} item{1}", "{0} elemento(s)")).toBe(true);
    expect(validTranslation("{0} to go", "faltan {1}")).toBe(false);
    expect(validTranslation("Save", "<b>Guardar</b>")).toBe(false);
    expect(validTranslation("Save", "")).toBe(false);
    expect(validTranslation("Save", "x".repeat(200))).toBe(false);
  });

  it("skips patterns with almost no fixed text", () => {
    expect(compile({ "{0} {1}": "{1} {0}" }).patterns).toHaveLength(0);
  });

  it("finds the catalog key on-screen text came from", () => {
    const cat = compile({ "{0} to go": "{0} to go", "Save": "Save" });
    expect(sourceKey(cat, "12 to go")).toBe("{0} to go");
    expect(sourceKey(cat, "Save")).toBe("Save");
    expect(sourceKey(cat, "Hazel & Co")).toBeNull();
  });

  it("skips numbers, emails and links", () => {
    expect(translatable("Publish")).toBe(true);
    expect(translatable("12")).toBe(false);
    expect(translatable("someone@example.com")).toBe(false);
    expect(translatable("https://example.com/x")).toBe(false);
  });
});

describe("languages", () => {
  it("knows which languages are right-to-left", () => {
    expect(isRtl("ar")).toBe(true);
    expect(isRtl("he")).toBe(true);
    expect(isRtl("fr")).toBe(false);
  });

  it("validates language codes", () => {
    expect(isLanguage("pt-PT")).toBe(true);
    expect(isLanguage("zh-Hant")).toBe(true);
    expect(isLanguage("xx")).toBe(false);
    expect(isLanguage("en;drop")).toBe(false);
    expect(new Set(LANGUAGES).size).toBe(LANGUAGES.length);
  });

  it("only auto-picks languages that ship with the app", () => {
    expect(pickFromBrowser(["de-AT", "en"])).toBe("de");
    expect(pickFromBrowser(["en-GB", "fr"])).toBe("en");
    expect(pickFromBrowser(["zh-TW", "ja"])).toBe("ja");
    expect(pickFromBrowser(["sw", "ko"])).toBeNull();
  });

  it("produces a boot script that parses", () => {
    expect(() => new Function(bootScript())).not.toThrow();
    expect(bootScript()).toContain("/^\\/s\\//");
  });
});

describe("bundled dictionaries", () => {
  const keys = catalog as string[];

  it("ships the same catalog to the server and the browser", () => {
    expect(readJson("public/i18n/catalog.json")).toEqual(keys);
  });

  for (const lang of BUNDLED) {
    it(`${lang} is valid and covers the interface`, () => {
      const dict = readJson(`public/i18n/${lang}.json`) as Dict;
      const set = new Set(keys);
      for (const [src, out] of Object.entries(dict)) {
        expect(set.has(src), `${lang}: stale key ${src}`).toBe(true);
        expect(validTranslation(src, out), `${lang}: ${src} → ${out}`).toBe(true);
        for (const h of holes(out)) expect(holes(src).has(h)).toBe(true);
      }
      expect(Object.keys(dict).length / keys.length).toBeGreaterThan(0.95);
    });
  }
});
