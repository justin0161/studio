import { describe, expect, it } from "vitest";
import { addDays, canTakeDeposit, cleanItems, depositFor, itemsTotal, money, normalizeQuoteSettings, parsePence, quoteMessage, quoteOpen, quoteRef, whatsAppQuoteLink } from "@/lib/apps/quotes";
import { staffForApp } from "@/lib/employees/staff";

describe("quotes", () => {
  it("reads prices the way people type them", () => {
    expect(parsePence("£12.50")).toBe(1250);
    expect(parsePence("1,200")).toBe(120000);
    expect(parsePence("12.5")).toBe(1250);
    expect(parsePence("abc")).toBe(0);
    expect(parsePence("")).toBe(0);
  });
  it("adds up lines and works out a tidy deposit", () => {
    const items = cleanItems([{ label: "Colour", qty: 1, pricePence: 9500 }, { label: "Cut", qty: 2, pricePence: 2250 }, { label: "", qty: 1, pricePence: 100 }]);
    expect(items).toHaveLength(2);
    expect(itemsTotal(items)).toBe(14000);
    expect(depositFor(14000, 25)).toBe(3500);
    expect(depositFor(9999, 25)).toBe(2500); // rounded to the pound over £20
    expect(depositFor(1000, 10)).toBe(100);
    expect(depositFor(1000, 0)).toBe(0);
  });
  it("formats money and references", () => {
    expect(money(14000)).toBe("£140");
    expect(money(1250)).toBe("£12.50");
    expect(quoteRef(7)).toBe("Q-0007");
  });
  it("cleans settings and only offers deposits with a way to pay", () => {
    const s = normalizeQuoteSettings({ depositPercent: 150, payLink: "javascript:alert(1)", sortCode: "123456", accountNumber: "12345678" });
    expect(s.depositPercent).toBe(100);
    expect(s.payLink).toBe("");
    expect(s.sortCode).toBe("12-34-56");
    expect(canTakeDeposit(s)).toBe(true);
    expect(canTakeDeposit(normalizeQuoteSettings({}))).toBe(false);
    expect(normalizeQuoteSettings({ payLink: "buy.stripe.com/abc" }).payLink).toBe("https://buy.stripe.com/abc");
  });
  it("writes the message and WhatsApp link", () => {
    const m = quoteMessage({ customerName: "Sarah Jones", title: "Full colour", totalPence: 14000, depositPence: 3500, number: 1 }, "Snip Studio", "https://x/q/1");
    expect(m).toContain("Hi Sarah");
    expect(m).toContain("£140 (deposit £35)");
    expect(whatsAppQuoteLink("07700 900123", "hi")).toBe("https://wa.me/447700900123?text=hi");
  });
  it("knows when a quote can still be answered", () => {
    expect(quoteOpen("sent", "2026-12-31", "2026-12-30")).toBe(true);
    expect(quoteOpen("viewed", "2026-12-01", "2026-12-30")).toBe(false);
    expect(quoteOpen("accepted", null, "2026-12-30")).toBe(false);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("Quinn runs quotes", () => {
    expect(staffForApp("quotes")?.id).toBe("quinn");
  });
});
