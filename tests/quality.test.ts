import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { assessSite, polishSite } from "@/lib/site/quality";
import { INDUSTRIES } from "@/lib/site/industries";
import { normalizeDoc } from "@/lib/site/schema";

// Every kind of business the generator knows about, described the way people actually type.
const PROMPTS = [
  "A bakery in Brighton that sells sourdough and celebration cakes",
  "Independent coffee shop with brunch in Bath",
  "Boutique hotel in York with 12 rooms",
  "An Italian restaurant in Bristol",
  "A hair salon called Glow in Manchester",
  "A barbershop in Glasgow doing skin fades and hot towel shaves",
  "A day spa with massage and facials",
  "Personal trainer and small gym in Leeds",
  "Reformer Pilates and yoga studio in Clapham",
  "Family dentist offering Invisalign in Leeds",
  "A physiotherapy clinic for sports injuries",
  "Chartered accountants for small businesses in Birmingham",
  "Family law solicitors in Oxford",
  "Wedding photographer based in the Cotswolds",
  "A brand and web design studio",
  "Architect and interior designer for home extensions",
  "Estate agents selling homes in Surrey",
  "NICEIC electrician in Bristol doing rewires and EV chargers",
  "Emergency plumber and boiler engineer in Cardiff",
  "Builders specialising in extensions and loft conversions",
  "Independent garage doing MOTs and servicing",
  "Domestic cleaning company in Reading",
  "Garden design and landscaping in Kent with a portfolio",
  "A florist offering same-day bouquets and wedding flowers",
  "Wedding planner in the Lake District",
  "Happy Paws dog grooming salon in Leeds",
  "A fashion boutique in Edinburgh",
  "GCSE and A level maths tutor",
  "A SaaS analytics startup for online shops",
  "Luxury black and gold cocktail bar in London",
  "A minimal dark mode portfolio for a freelance developer",
  "Something for my business",
  "A local handyman for odd jobs and repairs",
  "A management consultancy for charities",
];

describe("generated websites meet the quality bar", () => {
  it.each(PROMPTS)("%s", (prompt) => {
    const { doc } = polishSite(generateDemoSite({ prompt }));
    const report = assessSite(doc);
    const fails = report.checks.filter((c) => c.status === "fail");
    expect(fails, JSON.stringify(fails, null, 2)).toEqual([]);
    // Only "before you publish" reminders (things only the owner can supply) may warn.
    const warns = report.checks.filter((c) => c.status === "warn" && c.group !== "Before you publish");
    expect(warns, JSON.stringify(warns, null, 2)).toEqual([]);
    expect(report.score).toBeGreaterThanOrEqual(90);
  });

  it.each(INDUSTRIES.map((i) => i.key))("template: %s", (key) => {
    const { doc } = polishSite(generateDemoSite({ prompt: "", industry: key }));
    const bad = assessSite(doc).checks.filter((c) => c.status !== "pass" && c.group !== "Before you publish");
    expect(bad, JSON.stringify(bad, null, 2)).toEqual([]);
  });

  it("blueprints are complete and photos exist for every business type", async () => {
    const { PHOTO_SETS } = await import("@/lib/site/photos");
    for (const ind of INDUSTRIES) {
      expect(PHOTO_SETS[ind.photos ?? ind.key], ind.key).toBeDefined();
      expect(ind.testimonials.length, ind.key).toBe(3);
      expect(ind.headlines.length, ind.key).toBeGreaterThan(0);
      expect(ind.services.length % 3 === 0 || ind.services.length === 4, ind.key).toBe(true);
    }
  });

  it("generation is already clean before polishing", () => {
    for (const prompt of PROMPTS) {
      const { fixes } = polishSite(generateDemoSite({ prompt }));
      expect(fixes, prompt).toEqual([]);
    }
  });
});

describe("polishSite repairs typical AI output", () => {
  const raw = normalizeDoc({
    version: 1,
    brand: { name: "Acme Plumbing", tagline: "", logoUrl: "" },
    theme: { primary: "#8a8a8a", background: "#ffffff", surface: "#ffffff", text: "#9a9a9a", headingFont: "inter", bodyFont: "inter", radius: "md" },
    seo: { title: "", description: "" },
    nav: { cta: { label: "Call", href: "/quote" }, showCta: true },
    footer: { text: "", email: "", phone: "", address: "" },
    pages: [
      { id: "p1", slug: "", title: "Home", seo: { title: "", description: "" }, sections: [
        { id: "a", type: "hero", style: { tone: "default", padding: "lg", align: "left" }, props: { eyebrow: "", heading: "Elevate Your Bathroom With Cutting-Edge Plumbing", subheading: "In today's fast-paced world, look no further — we deliver seamless service.", primaryCta: { label: "Book", href: "/booking" }, secondaryCta: { label: "More", href: "#" }, image: "https://picsum.photos/seed/x/1600/900", layout: "image-bg" } },
        { id: "b", type: "features", style: { tone: "muted", padding: "md", align: "left" }, props: { heading: "Our Amazing Services", subheading: "", columns: 3, items: [1, 2, 3, 4].map((i) => ({ icon: "wrench", title: `Item ${i}`, text: "Text" })) } },
        { id: "c", type: "gallery", style: { tone: "muted", padding: "md", align: "left" }, props: { heading: "Work", subheading: "", images: [1, 2, 3, 4, 5, 6, 7].map(() => ({ src: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=1", caption: "" })) } },
      ] },
      { id: "p2", slug: "contact", title: "Contact", seo: { title: "", description: "" }, sections: [
        { id: "d", type: "contact", style: { tone: "default", padding: "md", align: "left" }, props: { heading: "Contact", text: "", email: "a@b.co", phone: "", address: "", hours: "", formTitle: "Send a message", submitLabel: "Send", showPhoneField: true } },
      ] },
    ],
  });

  it("fixes contrast, images, links, copy and layout", () => {
    const before = assessSite(raw);
    expect(before.checks.filter((c) => c.status === "fail").length).toBeGreaterThan(3);
    const { doc, fixes } = polishSite(raw);
    expect(fixes.length).toBeGreaterThan(4);
    const after = assessSite(doc);
    expect(after.checks.filter((c) => c.status === "fail"), JSON.stringify(after.checks.filter((c) => c.status === "fail"))).toEqual([]);
    const hero = doc.pages[0].sections[0].props as { heading: string; subheading: string; image: string; primaryCta: { href: string } };
    expect(hero.heading).toBe("Improve your bathroom with modern plumbing");
    expect(hero.subheading).not.toMatch(/fast-paced|look no further|seamless|—/i);
    expect(hero.image).toContain("images.unsplash.com");
    expect(hero.primaryCta.href).toBe("/contact");
    const gallery = doc.pages[0].sections.find((s) => s.type === "gallery")!.props as { images: { src: string }[] };
    expect(new Set(gallery.images.map((i) => i.src.split("?")[0])).size).toBe(gallery.images.length);
    expect([4, 5, 9]).toContain(gallery.images.length);
    expect(doc.pages[0].sections.at(-1)!.type).toBe("cta");
  });
});

describe("design personalities", () => {
  const home = (prompt: string) => generateDemoSite({ prompt }).pages[0].sections;
  it("gives editorial businesses big type, numbered lists and a spotlight review", () => {
    const s = home("A neighbourhood bakery in Brighton selling sourdough");
    expect((s[0].props as { layout: string }).layout).toBe("editorial");
    expect(s.filter((x) => x.type === "features").every((x) => (x.props as { variant: string }).variant === "list")).toBe(true);
    expect(s.some((x) => x.type === "testimonials" && (x.props as { variant: string }).variant === "spotlight")).toBe(true);
  });
  it("gives bold businesses a ticker band and a bento grid", () => {
    const s = home("A barbershop in Glasgow doing skin fades");
    expect(s[1].type).toBe("marquee");
    expect((s[1].props as { items: string[] }).items.length).toBeGreaterThanOrEqual(3);
    expect(s.some((x) => x.type === "features" && (x.props as { variant: string }).variant === "bento")).toBe(true);
  });
  it("keeps calm card layouts for soft businesses", () => {
    const s = home("A family dental practice in Leeds");
    expect(s.some((x) => x.type === "marquee")).toBe(false);
    expect(s.filter((x) => x.type === "features").every((x) => (x.props as { variant: string }).variant === "cards")).toBe(true);
  });
  it("removes a ticker with too few phrases and passes every variant site", () => {
    const doc = generateDemoSite({ prompt: "A barbershop in Glasgow" });
    (doc.pages[0].sections[1].props as { items: string[] }).items = ["One"];
    const { doc: fixed } = polishSite(doc, { structural: true });
    expect(fixed.pages[0].sections.some((x) => x.type === "marquee")).toBe(false);
    for (const p of ["A bakery in Brighton", "A barbershop in Glasgow", "A yoga studio in Bath"]) {
      const r = assessSite(polishSite(generateDemoSite({ prompt: p }), { structural: true }).doc);
      expect(r.checks.filter((c) => c.status === "fail")).toEqual([]);
    }
  });
});
