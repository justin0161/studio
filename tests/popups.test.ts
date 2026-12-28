import { describe, expect, it } from "vitest";
import { checkLead, defaultPopups, normalizePopups, pageSlug, popupFor, popupFromKind, POPUP_KINDS, triggerLabel } from "@/lib/apps/popups";

describe("popups", () => {
  it("starts with one ready-made offer popup for the business", () => {
    const s = defaultPopups("Bloom & Stem");
    expect(s.popups).toHaveLength(1);
    expect(s.popups[0].kind).toBe("offer");
    expect(s.popups[0].text).toContain("Bloom & Stem");
    expect(normalizePopups(s)).toEqual(s);
  });

  it("every ready-made popup asks for a way to reply", () => {
    for (const k of POPUP_KINDS) {
      const p = popupFromKind(k.id, "us");
      expect(p.fields.email || p.fields.phone).toBe(true);
    }
  });

  it("cleans up bad settings", () => {
    const s = normalizePopups({ popups: [{ id: "a", fields: { email: false, phone: false }, delay: 999, scroll: 3, trigger: "nope", headline: "x".repeat(200) }, { id: "a" }, ...Array(10).fill({})] });
    expect(s.popups).toHaveLength(6);
    const p = s.popups[0];
    expect(p.fields.email).toBe(true);
    expect(p.delay).toBe(120);
    expect(p.scroll).toBe(10);
    expect(p.trigger).toBe("delay");
    expect(p.headline).toHaveLength(80);
    expect(new Set(s.popups.map((x) => x.id)).size).toBe(6);
    expect(normalizePopups(null).popups).toEqual([]);
  });

  it("picks the first switched-on popup meant for the page", () => {
    const a = { ...popupFromKind("offer", "us", "a"), on: false };
    const b = { ...popupFromKind("quote", "us", "b"), pages: { only: "prices" } };
    const c = popupFromKind("list", "us", "c");
    const s = { popups: [a, b, c] };
    expect(popupFor(s, "/prices")?.id).toBe("b");
    expect(popupFor(s, "/")?.id).toBe("c");
    expect(popupFor({ popups: [a] }, "/")).toBeNull();
    expect(pageSlug("/prices/?x=1")).toBe("prices");
  });

  it("describes when it shows", () => {
    expect(triggerLabel({ ...popupFromKind("offer"), delay: 0 })).toBe("Straight away");
    expect(triggerLabel(popupFromKind("callback"))).toBe("50% down the page");
    expect(triggerLabel(popupFromKind("quote"))).toBe("When someone is about to leave");
  });

  it("checks what visitors send", () => {
    const offer = popupFromKind("offer");
    expect(checkLead(offer, { email: "nope" }).ok).toBe(false);
    expect(checkLead(offer, { email: "sam@example.com", phone: "0123456789" })).toEqual({ ok: true, name: "", email: "sam@example.com", phone: "", message: "" });
    const call = popupFromKind("callback");
    expect(checkLead(call, { name: "Sam", phone: "12" }).ok).toBe(false);
    expect(checkLead(call, { name: "Sam", phone: "07700 900123" }).ok).toBe(true);
    // asking for both: either will do
    const quote = popupFromKind("quote");
    expect(checkLead(quote, { phone: "07700 900123" }).ok).toBe(true);
    expect(checkLead(quote, { email: "sam@example.com" }).ok).toBe(true);
    expect(checkLead(quote, {}).ok).toBe(false);
    expect(checkLead(quote, { email: "bad", phone: "07700 900123" }).ok).toBe(false);
  });
});
