import { describe, expect, it } from "vitest";
import { APPS } from "@/lib/apps/catalog";
import { STAFF, staffById, staffForApp, isStaff } from "@/lib/employees/staff";
import { CHAT_MEMBERS } from "@/lib/employees/chat";

describe("AI employees", () => {
  it("every listed app is run by exactly one employee", () => {
    for (const a of APPS) expect(STAFF.filter((s) => s.apps.includes(a.id)).map((s) => s.id), a.id).toHaveLength(1);
  });
  it("employees only run apps that exist", () => {
    for (const s of STAFF) for (const id of s.apps) expect(APPS.some((a) => a.id === id), `${s.name}: ${id}`).toBe(true);
  });
  it("each employee is a chat member with a ghost, and Maxxe isn't one of them", () => {
    for (const s of STAFF) expect(CHAT_MEMBERS).toContain(s.id);
    expect(isStaff("maxxe")).toBe(false);
    expect(new Set(STAFF.map((s) => s.id)).size).toBe(STAFF.length);
  });
  it("finds who runs an app", () => {
    expect(staffForApp("bookings")?.name).toBe("Pip");
    expect(staffForApp("seo")?.name).toBe("Ace");
    expect(staffById("caspa")?.job).toBe("Listings Manager");
  });
});

describe("Scout, the marketing expert", () => {
  it("runs no app and is an employee you can chat with", async () => {
    const { staffById } = await import("@/lib/employees/staff");
    const { isChatMember } = await import("@/lib/employees/chat");
    const s = staffById("scout");
    expect(s?.job).toBe("Marketing Expert");
    expect(s?.apps).toEqual([]);
    expect(isChatMember("scout")).toBe(true);
  });
});
