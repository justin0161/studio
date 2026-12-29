import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { generateDemoSite } from "@/lib/site/demo-generator";

// A tiny in-memory stand-in for the database, enough for the phone webhooks.
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
let seq = 0;
function q(table: string) {
  const filters: [string, unknown][] = [];
  let patch: Row | null = null, insert: Row | null = null;
  const rows = () => (db[table] ??= []).filter((r) => filters.every(([k, v]) => r[k] === v));
  const api = {
    select: () => api, order: () => api, limit: () => api,
    eq: (k: string, v: unknown) => { filters.push([k, v]); return api; },
    insert: (r: Row) => { insert = { id: `id${++seq}`, ...r }; (db[table] ??= []).push(insert); return api; },
    update: (r: Row) => { patch = r; return api; },
    maybeSingle: async () => ({ data: insert ?? rows()[0] ?? null }),
    single: async () => ({ data: insert ?? rows()[0] ?? null }),
    then: (res: (v: unknown) => void) => { if (patch) rows().forEach((r) => Object.assign(r, patch)); res({ data: rows(), error: null }); },
  };
  return api;
}
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: q }), hasAdminKey: () => true }));
const sent: { from: string; to: string; body: string }[] = [];
vi.mock("@/lib/phone/twilio", async (orig) => ({ ...(await orig<object>()), sendSms: async (from: string, to: string, body: string) => { sent.push({ from, to, body }); return `SM${sent.length}`; } }));

const { onMissedCall, onText } = await import("@/lib/phone/handle");
const { validTwilioRequest } = await import("@/lib/phone/twilio");

const DOT = "+447700900001", OWNER = "+447700900002", CALLER = "+447700900003";
beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  sent.length = 0;
  db.sites = [{ id: "s1", name: "Flow Right", draft: generateDemoSite({ prompt: "A friendly plumber in Leeds called Flow Right" }) }];
  db.phone_lines = [{ id: "l1", workspace_id: "w1", site_id: "s1", business_number: OWNER, dot_number: DOT, status: "active", auto_reply: true }];
  db.reception_settings = [{ site_id: "s1", settings: { escalation: "07700 900002" } }];
});

describe("Dot's phone webhooks", () => {
  it("texts a missed caller straight away and logs it as an enquiry", async () => {
    const xml = await onMissedCall({ To: DOT, From: CALLER, CallSid: "CA1" });
    expect(xml).toContain("We've just sent you a text");
    expect(sent[0]).toMatchObject({ from: DOT, to: CALLER });
    expect(sent[0].body.length).toBeLessThanOrEqual(320);
    expect(db.leads).toHaveLength(1);
    expect(db.leads[0]).toMatchObject({ phone: "07700 900003", site_id: "s1" });
    expect(db.phone_messages.map((m) => m.kind)).toEqual(["call", "sms"]);
  });

  it("holds a whole conversation by text and tells the owner when it's ready", async () => {
    await onMissedCall({ To: DOT, From: CALLER, CallSid: "CA1" });
    const a = await onText({ To: DOT, From: CALLER, Body: "Hi, can you quote for a new boiler?", MessageSid: "SM_a" });
    expect(a).toMatch(/<Message>.*postcode/);
    const b = await onText({ To: DOT, From: CALLER, Body: "LS6 2AB", MessageSid: "SM_b", NumMedia: "0" });
    expect(b).toMatch(/photo/);
    await onText({ To: DOT, From: CALLER, Body: "", MessageSid: "SM_c", NumMedia: "1" });
    const d = await onText({ To: DOT, From: CALLER, Body: "Sarah", MessageSid: "SM_d" });
    expect(d).toMatch(/someone will get back to you soon/);
    const alert = sent.find((m) => m.to === OWNER);
    expect(alert?.body).toMatch(/^Dot: Quote request from Sarah, LS6 2AB/);
    expect(db.leads).toHaveLength(1);
    expect(db.leads[0].message).toContain("What they said");
    expect(db.leads[0].read_at).toBeNull();
    // Twilio retrying the same message is ignored.
    expect(await onText({ To: DOT, From: CALLER, Body: "Sarah", MessageSid: "SM_d" })).not.toContain("<Message>");
  });

  it("alerts the owner at once in an emergency", async () => {
    const xml = await onText({ To: DOT, From: CALLER, Body: "Water is pouring through my ceiling!", MessageSid: "SM_e" });
    expect(xml).toContain("urgent");
    expect(xml).toContain("07700 900002");
    expect(sent.find((m) => m.to === OWNER)?.body).toMatch(/URGENT/);
  });

  it("keeps replies back when the owner turned auto-reply off, and ignores unknown or paused lines", async () => {
    db.phone_lines[0].auto_reply = false;
    expect(await onText({ To: DOT, From: CALLER, Body: "Can I book in?", MessageSid: "SM_f" })).not.toContain("<Message>");
    expect(db.phone_messages.find((m) => m.direction === "out")?.status).toBe("draft");
    expect(await onText({ To: "+447700999999", From: CALLER, Body: "hi" })).not.toContain("<Message>");
    db.phone_lines[0].status = "paused";
    expect(await onMissedCall({ To: DOT, From: CALLER })).toContain("isn't taking calls");
  });

  it("can't text back a hidden number, and stops on STOP", async () => {
    expect(await onMissedCall({ To: DOT, From: "anonymous" })).toContain("Your number is hidden");
    expect(sent).toHaveLength(0);
    expect(await onText({ To: DOT, From: CALLER, Body: "STOP", MessageSid: "SM_g" })).not.toContain("<Message>");
  });

  it("only trusts requests signed with Twilio's key", () => {
    process.env.TWILIO_AUTH_TOKEN = "x".repeat(32);
    const url = "https://app.example.com/api/phone/sms";
    const params = { From: CALLER, To: DOT, Body: "hi" };
    const data = url + Object.keys(params).sort().map((k) => k + params[k as keyof typeof params]).join("");
    const good = createHmac("sha1", "x".repeat(32)).update(data).digest("base64");
    expect(validTwilioRequest(url, params, good)).toBe(true);
    expect(validTwilioRequest(url, { ...params, Body: "changed" }, good)).toBe(false);
    expect(validTwilioRequest(url, params, null)).toBe(false);
    delete process.env.TWILIO_AUTH_TOKEN;
  });
});
