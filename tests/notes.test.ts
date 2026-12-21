import { describe, expect, it } from "vitest";
import { NOTE_BODY_MAX, NOTE_COLORS, cleanNote, isNoteColor, moveId, noteTilt } from "@/lib/notes";
import { noteWords, searchNotes } from "@/lib/notes";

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

describe("Work Office App searching your notes", () => {
  const note = (id: string, body: string, updated = "2026-12-01T00:00:00Z") => ({ id, body, color: "yellow" as const, sort: 0, created_at: updated, updated_at: updated });
  const notes = [
    note("a", "Supplier Dave: 07700 900456, ring before 10am"),
    note("b", "Order more coffee cups on Friday"),
    note("c", "Plumber came Tuesday, invoice £120"),
    note("d", ""),
  ];

  it("finds the note that answers the question", () => {
    expect(searchNotes(notes, "What was the supplier's number?")[0].note.id).toBe("a");
    expect(searchNotes(notes, "when do I order cups")[0].note.id).toBe("b");
  });

  it("matches the start of a longer word", () => {
    expect(searchNotes(notes, "plumb")[0].note.id).toBe("c");
  });

  it("ignores little words and empty notes", () => {
    expect(searchNotes(notes, "what is the")).toEqual([]);
    expect(searchNotes(notes, "anything").length).toBe(0);
  });

  it("only returns clear matches when strict", () => {
    expect(searchNotes(notes, "how do I publish my website and add coffee", { strict: true })).toEqual([]);
    expect(searchNotes(notes, "supplier number", { strict: true }).map((m) => m.note.id)).toEqual(["a"]);
  });

  it("keeps the important words", () => {
    expect(noteWords("What's Dave's number? 07700")).toEqual(["what", "dave", "number", "07700"].filter((w) => w !== "what"));
  });
});
