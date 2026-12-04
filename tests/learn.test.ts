import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_LESSON_KEYS, COURSES, LEVELS, courseMinutes, findCourse, lessonKey, type Step } from "@/lib/learn/courses";
import { HELP_PATHS } from "@/lib/help/guide";
import catalog from "@/i18n/catalog.json";

const pub = (p: string) => path.resolve(__dirname, "..", "public", p.replace(/^\//, ""));
const steps = COURSES.flatMap((c) => c.lessons.flatMap((l) => l.steps.map((s) => ({ c, l, s }))));
const texts = (s: Step): string[] =>
  s.t === "say" || s.t === "tip" ? [s.text]
  : s.t === "image" || s.t === "video" ? [s.alt]
  : s.t === "reply" ? s.options
  : s.t === "quiz" ? [s.question, s.why, ...s.options]
  : [s.label];

describe("Learn courses", () => {
  it("have unique ids that fit the progress table", () => {
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
    for (const c of COURSES) {
      expect(c.lessons.length).toBeGreaterThan(0);
      expect(new Set(c.lessons.map((l) => l.id)).size).toBe(c.lessons.length);
      expect(LEVELS).toContain(c.level);
      for (const l of c.lessons) expect(lessonKey(c.id, l.id)).toMatch(/^[a-z0-9-]{1,40}\/[a-z0-9-]{1,40}$/);
    }
    expect(ALL_LESSON_KEYS.size).toBe(COURSES.reduce((n, c) => n + c.lessons.length, 0));
    expect(findCourse("nope")).toBeNull();
    expect(courseMinutes(COURSES[0])).toBeGreaterThan(0);
  });

  it("only show pictures and clips that ship with the app", () => {
    for (const c of COURSES) expect(existsSync(pub(`/learn/${c.cover}.webp`)), c.cover).toBe(true);
    for (const { s } of steps) {
      if (s.t === "image") expect(existsSync(pub(s.src)), s.src).toBe(true);
      if (s.t === "video") { expect(existsSync(pub(s.src)), s.src).toBe(true); expect(existsSync(pub(s.poster)), s.poster).toBe(true); }
    }
  });

  it("link only to real pages", () => {
    for (const { s } of steps) if (s.t === "try") expect(HELP_PATHS, s.href).toContain(s.href);
  });

  it("have answerable quizzes and replies", () => {
    for (const { s, l } of steps) {
      if (s.t === "quiz") {
        expect(s.options.length, l.id).toBeGreaterThanOrEqual(2);
        expect(s.answer).toBeGreaterThanOrEqual(0);
        expect(s.answer).toBeLessThan(s.options.length);
        expect(new Set(s.options).size).toBe(s.options.length);
      }
      if (s.t === "reply") expect(s.options.length).toBeGreaterThan(0);
    }
    for (const c of COURSES) for (const l of c.lessons) expect(l.steps.some((s) => s.t === "say"), l.id).toBe(true);
  });

  it("keep bold markers paired", () => {
    for (const { s } of steps) for (const t of texts(s)) expect((t.match(/\*\*/g) ?? []).length % 2, t).toBe(0);
  });

  it("are in the translation catalog, so every language gets them", () => {
    const keys = new Set(catalog as string[]);
    const norm = (t: string) => t.replace(/\s+/g, " ").trim();
    const acronym = (t: string) => /^[A-Z]+$/.test(t); // brand words like "AI" stay as they are
    for (const c of COURSES) {
      for (const t of [c.title, c.blurb, c.level, ...c.lessons.map((l) => l.title)]) expect(keys.has(norm(t)), t).toBe(true);
    }
    for (const { s } of steps) for (const t of texts(s)) if (!acronym(t)) expect(keys.has(norm(t)), t).toBe(true);
  });
});
