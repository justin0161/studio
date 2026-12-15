import { describe, expect, it } from "vitest";
import { CAN_DO, CHAT_MEMBERS, CHIPS, INTRO, OWNER, canDo, detectIntent, findUrls, isChatMember, pasted, socialTopic, statusText } from "@/lib/employees/chat";

describe("team chat: who does what", () => {
  it("has a chat, intro, chips and abilities for everyone", () => {
    expect(CHAT_MEMBERS).toEqual(["caspa", "pip", "bruno", "millie", "dex", "ziggy", "scout", "dot", "ace", "penny"]);
    for (const m of CHAT_MEMBERS) {
      expect(INTRO[m].length).toBeGreaterThan(20);
      expect(CAN_DO[m].length).toBeGreaterThan(20);
      expect(CHIPS[m].length).toBeGreaterThan(0);
    }
    expect(isChatMember("ziggy")).toBe(true);
    expect(isChatMember("bob")).toBe(false);
  });
  it("lets Ghozio ask anyone, and teammates do their own jobs", () => {
    expect(canDo("caspa", "social")).toBe(true);
    expect(canDo("ziggy", "social")).toBe(true);
    expect(canDo("ziggy", "email")).toBe(false);
    expect(canDo("penny", "email")).toBe(true);
    expect(canDo("millie", "social")).toBe(false);
    expect(OWNER.enquiry).toBe("pip");
  });
  it("every chip is understood by the person it's shown for", () => {
    for (const m of CHAT_MEMBERS) for (const c of CHIPS[m]) {
      const i = detectIntent(c);
      expect(i, `${m}: ${c}`).not.toBeNull();
      if (i && "kind" in i && i.kind !== "hello" && i.kind !== "help") expect(canDo(m, i.kind), `${m}: ${c}`).toBe(true);
    }
  });
});

describe("understanding a message without AI", () => {
  it("spots greetings and questions about what they do", () => {
    expect(detectIntent("hey!")).toEqual({ kind: "hello" });
    expect(detectIntent("What can you do?")).toEqual({ kind: "help" });
  });
  it("finds jobs", () => {
    expect(detectIntent("Reply to my latest enquiry")?.kind).toBe("enquiry");
    expect(detectIntent("can you answer my new review")?.kind).toBe("review");
    expect(detectIntent("Check my website in Google")?.kind).toBe("seo");
    expect(detectIntent("set up a workflow")?.kind).toBe("workflows");
    expect(detectIntent("What needs me today?")?.kind).toBe("status");
  });
  it("tells a week of posts from one post", () => {
    expect(detectIntent("Make my social media week")).toEqual({ kind: "social", days: 7, topic: "" });
    expect(detectIntent("Write one post about our new sourdough")).toEqual({ kind: "social", days: 1, topic: "our new sourdough" });
  });
  it("picks the kind of email", () => {
    expect(detectIntent("Write an email about a special offer")).toMatchObject({ kind: "email", goal: "offer" });
    expect(detectIntent("email everyone about our open day")).toMatchObject({ kind: "email", goal: "event" });
    expect(detectIntent("Write a newsletter email")).toMatchObject({ kind: "email", goal: "newsletter" });
  });
  it("reads pasted messages and website addresses", () => {
    const i = detectIntent("Reply to this: Hi, do you make gluten free cakes for Saturday?");
    expect(i).toMatchObject({ kind: "enquiry", message: "Hi, do you make gluten free cakes for Saturday?" });
    expect(pasted("reply: hi")).toBeUndefined();
    expect(detectIntent("compare me with competitor bakery.co.uk and https://rival.com/about")).toEqual({ kind: "competitors", urls: ["bakery.co.uk", "https://rival.com/about"] });
    expect(findUrls("email me at sam@example.com")).toEqual([]);
  });
  it("doesn't guess", () => expect(detectIntent("the weather is nice")).toBeNull());
  it("keeps useful topics only", () => {
    expect(socialTopic("plan posts for our social media")).toBe("");
    expect(socialTopic("posts about the Christmas menu!")).toBe("the Christmas menu");
  });
});

describe("what's waiting", () => {
  it("summarises plainly", () => {
    expect(statusText({ enquiries: 0, reviews: 0, drafts: 0, seoLeft: 0 })).toMatch(/all caught up/);
    expect(statusText({ enquiries: 2, reviews: 1, drafts: 1, seoLeft: null })).toBe("Here's what's waiting: 1 draft is ready for you to check, 2 enquiries are waiting for a reply, 1 review needs an answer.");
  });
});
