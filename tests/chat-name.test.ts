import { describe, expect, it } from "vitest";
import { NAME_SKIP, hasName, nameFromReply } from "@/lib/employees/chat";

describe("naming a new website in the chat", () => {
  it("reads a name from a reply", () => {
    expect(nameFromReply("Glow Studio")).toBe("Glow Studio");
    expect(nameFromReply("it's called glow studio.")).toBe("Glow Studio");
    expect(nameFromReply("Call it \"Muddy Paws\"")).toBe("Muddy Paws");
  });
  it("ignores replies that aren't names", () => {
    expect(nameFromReply("what should I call it?")).toBeNull();
    expect(nameFromReply("I run a small salon in the north of Manchester and we do colour and cuts")).toBeNull();
  });
  it("lets Maxxe choose", () => {
    expect(NAME_SKIP.test("Choose a name for me")).toBe(true);
    expect(NAME_SKIP.test("you pick")).toBe(true);
    expect(NAME_SKIP.test("Glow Studio")).toBe(false);
  });
  it("spots a name already in the request", () => {
    expect(hasName("a bakery called Crumbs")).toBe(true);
    expect(hasName("a hairdresser in Manchester")).toBe(false);
  });
});
