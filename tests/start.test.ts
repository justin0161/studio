import { describe, expect, it } from "vitest";
import { routeStart } from "@/lib/start";

describe("routeStart", () => {
  it("spots a web address in any usual form", () => {
    expect(routeStart("bloomflorist.co.uk")).toEqual({ kind: "website", url: "https://bloomflorist.co.uk", host: "bloomflorist.co.uk" });
    expect(routeStart("https://www.bloom.com/about")).toMatchObject({ kind: "website", host: "bloom.com" });
    expect(routeStart("  WWW.Bloom.com ")).toMatchObject({ kind: "website", url: "https://WWW.Bloom.com" });
  });
  it("treats questions as questions for Work Office App", () => {
    expect(routeStart("How much does it cost?")).toEqual({ kind: "question", text: "How much does it cost?" });
    expect(routeStart("can I use my own domain")).toMatchObject({ kind: "question" });
  });
  it("builds from a description", () => {
    expect(routeStart("A florist in Bath selling wedding flowers")).toEqual({ kind: "describe", text: "A florist in Bath selling wedding flowers" });
    expect(routeStart("A cafe on example.com street")).toMatchObject({ kind: "describe" });
  });
  it("asks for more when it's too short", () => {
    expect(routeStart("")).toEqual({ kind: "short" });
    expect(routeStart("cafe")).toEqual({ kind: "short" });
  });
});
