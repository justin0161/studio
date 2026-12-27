import { describe, expect, it } from "vitest";
import { cleanLook, cleanName, cleanSkills, customKey, introFor, isCustomKey, lookFrom, planJob, SKILLS } from "@/lib/employees/custom";
import { appById } from "@/lib/apps/catalog";

describe("custom employees", () => {
  it("reads a look from plain words", () => {
    expect(lookFrom("A navy ghost with glasses and a cheeky grin")).toEqual({ color: "navy", accessory: "glasses", expression: "cheeky" });
    expect(lookFrom("wearing a hard hat, dark green")).toMatchObject({ color: "forest", accessory: "hardhat" });
    expect(lookFrom("just friendly")).toEqual({ expression: "happy" });
    expect(cleanLook({ color: "neon", accessory: "cape" })).toEqual({ color: "teal", accessory: "none", expression: "happy" });
  });
  it("matches a job to real skills", () => {
    const p = planJob("Take bookings, chase reviews and send quotes with a deposit");
    expect(p.skills).toEqual(["bookings", "quotes", "reviews"]);
    expect(p.cant).toEqual([]);
    expect(p.title).toBe("Customer Assistant");
    expect(planJob("Help me get more customers and beat my competitors").skills).toEqual(["advice"]);
  });
  it("says what it can't do, with a reason and alternatives", () => {
    const p = planJob("Answer the phone and post on Instagram for me");
    expect(p.cant.map((c) => c.topic)).toEqual(["Phone calls", "Posting on social media"]);
    expect(p.cant[0].alternatives.length).toBeGreaterThan(0);
    expect(p.skills).toEqual([]);
    expect(p.unknown).toBeNull();
    // "take payments" is explained, not mistaken for the quotes skill
    const pay = planJob("take payments for my quotes");
    expect(pay.cant[0].topic).toBe("Taking payments");
    expect(pay.skills).toEqual(["quotes"]);
    expect(planJob("edit my website every week").cant[0].alternatives[0].label).toBe("Maxxe");
  });
  it("is honest when nothing matches", () => {
    const p = planJob("water my plants");
    expect(p.skills).toEqual([]);
    expect(p.unknown?.alternatives.length).toBe(3);
  });
  it("only uses real apps", () => {
    for (const s of SKILLS) if (s.id !== "advice") expect(appById(s.id), s.id).toBeTruthy();
    expect(cleanSkills(["bookings", "nope", "bookings", 3])).toEqual(["bookings"]);
  });
  it("names, keys and intros", () => {
    expect(cleanName("  Bo<script>b  ")).toBe("Boscriptb");
    expect(isCustomKey(customKey("123e4567-e89b-12d3-a456-426614174000"))).toBe(true);
    expect(isCustomKey("c_nope")).toBe(false);
    const i = introFor("Bea", ["bookings", "reviews"]);
    expect(i.intro).toBe("I'm Bea. I take bookings on your website and collect reviews and show off the best ones. Ask me any time.");
    expect(i.chips).toEqual(["Switch on bookings", "Switch on reviews", "What can you do?"]);
  });
});
