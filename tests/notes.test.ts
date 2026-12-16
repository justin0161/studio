import { describe, expect, it } from "vitest";
import { NOTE_BODY_MAX, NOTE_COLORS, cleanNote, isNoteColor, moveId, noteTilt } from "@/lib/notes";

describe("My notes", () => {
  it("tilts each note slightly, the same way every time", () => {
    const ids = ["7fbd14c6-2ee9-4ef8-a64b-9b2bf3cd88a2", "0b5d6f1e-0000-4000-8000-000000000001", "a"];
    for (const id of ids) {
      expect(noteTilt(id)).toBe(noteTilt(id));
      expect(Math.abs(noteTilt(id))).toBeLessThanOrEqual(2.2);
    }
  });

  it("tidies what's written and keeps it within the limit", () => {
    expect(cleanNote("a  \r\nb\t\rc")).toBe("a\nb\nc");
    expect(cleanNote(42)).toBe("");
    expect(cleanNote("x".repeat(NOTE_BODY_MAX + 50))).toHaveLength(NOTE_BODY_MAX);
  });

  it("only accepts the paper colours", () => {
    for (const c of Object.keys(NOTE_COLORS)) expect(isNoteColor(c)).toBe(true);
    expect(isNoteColor("red")).toBe(false);
    expect(isNoteColor(undefined)).toBe(false);
  });

  it("moves a note to where another one is", () => {
    expect(moveId(["a", "b", "c", "d"], "a", "c")).toEqual(["b", "c", "a", "d"]);
    expect(moveId(["a", "b", "c", "d"], "d", "a")).toEqual(["d", "a", "b", "c"]);
    expect(moveId(["a", "b"], "a", "a")).toEqual(["a", "b"]);
    expect(moveId(["a", "b"], "x", "a")).toEqual(["a", "b"]);
  });
});
