import { describe, expect, it } from "vitest";
import { cleanNumber, normalizeWhatsApp, whatsAppLink } from "@/lib/apps/whatsapp";
import { announcementShowing, cleanLink, normalizeAnnouncement } from "@/lib/apps/announcement";
import { APPS, appById, PARKED_APPS } from "@/lib/apps/catalog";

describe("WhatsApp Chat", () => {
  it("cleans phone numbers into international digits", () => {
    expect(cleanNumber("+44 7700 900123")).toBe("447700900123");
    expect(cleanNumber("0044 (7700) 900-123")).toBe("447700900123");
    expect(cleanNumber("07700 900123")).toBe("447700900123");
    expect(cleanNumber("hello")).toBe("");
    expect(cleanNumber("123")).toBe("");
  });
  it("normalizes settings safely", () => {
    const s = normalizeWhatsApp({ number: "+1 (415) 555-0100", label: "", side: "left", message: "  Hi   there " });
    expect(s).toEqual({ number: "14155550100", label: "Chat on WhatsApp", side: "left", message: "Hi there" });
    expect(normalizeWhatsApp(null).number).toBe("");
    expect(normalizeWhatsApp({ side: "top" }).side).toBe("right");
  });
  it("builds a wa.me link with the message encoded", () => {
    expect(whatsAppLink({ number: "447700900123", message: "Hi & hello" })).toBe("https://wa.me/447700900123?text=Hi%20%26%20hello");
    expect(whatsAppLink({ number: "447700900123", message: "" })).toBe("https://wa.me/447700900123");
  });
});

describe("Announcement Bar", () => {
  it("only keeps safe links", () => {
    expect(cleanLink("/contact")).toBe("/contact");
    expect(cleanLink("https://example.com/a")).toBe("https://example.com/a");
    expect(cleanLink("javascript:alert(1)")).toBe("");
    expect(cleanLink("//evil.com")).toBe("");
  });
  it("drops the button text without a link and bad dates", () => {
    const s = normalizeAnnouncement({ text: "Sale", linkLabel: "Go", linkUrl: "javascript:x", until: "soon", tone: "neon" });
    expect(s).toMatchObject({ text: "Sale", linkLabel: "", linkUrl: "", until: "", tone: "brand" });
  });
  it("hides itself after its last day", () => {
    const s = normalizeAnnouncement({ text: "Closed Monday", until: "2026-12-24" });
    expect(announcementShowing(s, "2026-12-24")).toBe(true);
    expect(announcementShowing(s, "2026-12-25")).toBe(false);
    expect(announcementShowing({ ...s, text: "" }, "2026-01-01")).toBe(false);
  });
});

describe("app catalogue", () => {
  it("offers the new apps and parks the ones that don't work", () => {
    expect(appById("whatsapp")).toBeTruthy();
    expect(appById("announcement")).toBeTruthy();
    expect(appById("automations")).toBeUndefined();
    expect(appById("saas")).toBeUndefined();
    expect(PARKED_APPS.map((a) => a.id)).toEqual(expect.arrayContaining(["automations", "saas", "store"]));
  });
  it("never points to an app that isn't offered", () => {
    for (const a of APPS) for (const c of a.connects ?? []) expect(appById(c.app), `${a.id} -> ${c.app}`).toBeTruthy();
  });
});
