import { describe, expect, it } from "vitest";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { factsFromDoc } from "@/lib/employees/work";
import { cleanSettings, DEFAULT_RECEPTION } from "@/lib/employees/reception";
import { cleanThread, dotReply, newThread, opener, ownerAlert, threadSummary, type ThreadState } from "@/lib/phone/conversation";
import { forwardingCodes, isWithheld, messageReply, prettyUk, sayAndHangUp, toE164 } from "@/lib/phone/numbers";

const f = factsFromDoc(generateDemoSite({ prompt: "A friendly plumber in London fixing boilers and leaks" }), "");
const s = DEFAULT_RECEPTION;

function chat(lines: string[], st = s) {
  let state: ThreadState = newThread();
  const out: { reply: string | null; alert: boolean }[] = [];
  for (const l of lines) { const t = dotReply(f, st, state, l); state = t.state; out.push({ reply: t.reply, alert: t.alert }); }
  return { out, state };
}

describe("Dot's phone line", () => {
  it("handles UK numbers and forwarding codes", () => {
    expect(toE164("07700 900123")).toBe("+447700900123");
    expect(toE164("+44 20 7946 0000")).toBe("+442079460000");
    expect(toE164("0044 113 496 0000")).toBe("+441134960000");
    expect(toE164("12345")).toBe("");
    expect(prettyUk("+447700900123")).toBe("07700 900123");
    expect(forwardingCodes("+447700900123")[0].code).toBe("**61*07700900123#");
    expect(isWithheld("anonymous")).toBe(true);
    expect(isWithheld("+447700900123")).toBe(false);
    expect(sayAndHangUp("Hi & bye")).toContain("Hi &amp; bye");
    expect(messageReply(null)).not.toContain("<Message>");
  });

  it("opens straight away with the owner's words", () => {
    expect(opener(f, s, true)).toContain(f.name);
    expect(opener(f, s, true).length).toBeLessThanOrEqual(320);
  });

  it("takes a quote one question at a time and says someone will get back to them", () => {
    const { out, state } = chat(["Hi, can you quote to replace my kitchen tap?", "SW19 4AB", "no photo sorry", "Sarah"]);
    expect(out[0].reply).toMatch(/postcode/);
    expect(out[1].reply).toMatch(/photo/);
    expect(out[2].reply).toMatch(/name/);
    expect(out[3].reply).toMatch(/Sarah/);
    expect(out[3].reply).toMatch(/someone will get back to you soon/);
    expect(out[3].alert).toBe(true);
    expect(state.done).toBe(true);
    expect(state.bucket).toBe("QUOTE");
    expect(state.lead).toMatchObject({ postcode: "SW19 4AB", name: "Sarah" });
    for (const o of out) expect(o.reply!).not.toMatch(/£|confirmed|booked in for/i);
  });

  it("gets a booking's service and time, never confirming it", () => {
    const { out, state } = chat(["Can I book a boiler service?", "Thursday morning", "Tom"]);
    expect(out[0].reply).toMatch(/day and time/);
    expect(out[1].reply).toMatch(/name/);
    expect(out[2].reply).toMatch(/someone will get back to you soon/);
    expect(out[2].reply).not.toMatch(/confirmed|see you/i);
    expect(state.lead.when).toBe("Thursday AM");
  });

  it("puts safety first in an emergency and tells the team at once", () => {
    const esc = cleanSettings({ ...s, escalation: "07700 900123" });
    const { out, state } = chat(["I can smell gas in the kitchen!", "Priya"], esc);
    expect(out[0].alert).toBe(true);
    expect(out[0].reply).toContain("0800 111 999");
    expect(out[0].reply).toContain("07700 900123");
    expect(state.bucket).toBe("EMERGENCY");
    expect(out[1].reply).toMatch(/as soon as possible/);
    const leak = chat(["Can you look at my boiler", "actually a pipe has just burst everywhere"]);
    expect(leak.state.bucket).toBe("EMERGENCY");
    expect(leak.out[1].alert).toBe(true);
  });

  it("never guesses prices and stops when asked", () => {
    const { out } = chat(["How much do you charge?"]);
    expect(out[0].reply).toMatch(/confirm prices/);
    expect(out[0].reply).not.toMatch(/£/);
    expect(chat(["STOP"]).out[0].reply).toBeNull();
  });

  it("after handing over, reassures without starting again", () => {
    const { state } = chat(["Can I book a boiler service?", "Friday afternoon", "Tom"]);
    const more = dotReply(f, s, state, "Also the radiator upstairs is cold");
    expect(more.reply).toMatch(/added that/);
    expect(more.reply).toMatch(/someone will get back to you soon/i);
    expect(more.alert).toBe(false);
    expect(dotReply(f, s, state, "Thanks!").reply).toBeNull();
  });

  it("writes up the conversation for the owner", () => {
    const { state } = chat(["Can you quote to fix a leaking tap? SW19", "no photo", "Sarah"]);
    expect(ownerAlert(state, "07700 900999")).toMatch(/^Dot: Quote request from Sarah, SW19/);
    expect(ownerAlert(state, "07700 900999").length).toBeLessThanOrEqual(320);
    expect(threadSummary(state)).toContain("What they said");
    expect(cleanThread({ bucket: "NOPE", asked: ["name", "x"], turns: -5 })).toMatchObject({ bucket: null, asked: ["name"], turns: 0 });
  });
});

describe("what the customer needs", () => {
  it("keeps it short", async () => {
    const { readNeed } = await import("@/lib/employees/reception");
    expect(readNeed("Can I book a boiler service?", ["Boiler installation", "Repairs & servicing"])).toBe("Boiler service");
    expect(readNeed("can you service my boiler", ["Boiler servicing", "Leak repairs"])).toBe("Boiler servicing");
  });
});
