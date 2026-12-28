import { describe, expect, it } from "vitest";
import { TEAM_ON } from "@/lib/features";
import { CAN_DO, CHAT_MEMBERS, CHIPS, INTRO, OWNER, canDo, detectIntent, findUrls, isBrainQuestion, isChatMember, maxxeShortcut, pasted, socialTopic, statusText } from "@/lib/employees/chat";

describe("team chat: who does what", () => {
  it("has a chat, intro, chips and abilities for everyone", () => {
    expect(CHAT_MEMBERS).toEqual(["caspa", "pip", "bruno", "millie", "ziggy", "dot", "ace", "penny", "maxxe", "scout", "quinn", "poppy"]);
    for (const m of CHAT_MEMBERS) {
      expect(INTRO[m].length).toBeGreaterThan(20);
      expect(CAN_DO[m].length).toBeGreaterThan(20);
      expect(CHIPS[m].length).toBeGreaterThan(0);
    }
    expect(isChatMember("ziggy")).toBe(true);
    expect(isChatMember("bob")).toBe(false);
  });
  it("lets Morgan ask anyone, and teammates do their own jobs", () => {
    expect(canDo("caspa", "social")).toBe(true);
    expect(canDo("ziggy", "social")).toBe(true);
    expect(canDo("ziggy", "email")).toBe(false);
    expect(canDo("penny", "email")).toBe(true);
    expect(canDo("millie", "social")).toBe(false);
    expect(OWNER.enquiry).toBe("pip");
  });
  it("every chip is understood by the person it's shown for", () => {
    for (const m of CHAT_MEMBERS) for (const c of CHIPS[m]) {
      if (m === "caspa" && isBrainQuestion(c)) continue;
      // Scout answers anything: their chips go to the marketing expert, not the intent matcher.
      if (m === "scout" || m === "quinn" || m === "poppy") continue;
      // With the team off, Maxxe answers dashboard questions ("Show my enquiries") with a link.
      if (m === "maxxe" && !TEAM_ON && maxxeShortcut(c, null)) continue;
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
  it("sends website jobs to Maxxe, and leaves Google, posts and emails to the others", () => {
    const want = (m: string) => { const i = detectIntent(m); return i?.kind === "website" ? i.want : i?.kind; };
    expect(want("Make me a new website")).toBe("create");
    expect(want("make a website for my dog grooming business in Leeds")).toBe("create");
    expect(want("change the headline to Fresh bread every morning")).toBe("edit");
    expect(want("make my website look more premium")).toBe("edit");
    expect(want("update our opening hours on the website")).toBe("edit");
    expect(want("Try a new look")).toBe("look");
    expect(want("Add a booking form")).toBe("apps");
    expect(want("Publish my website")).toBe("publish");
    expect(want("I want to use my own domain")).toBe("domain");
    expect(want("connect my existing wordpress site")).toBe("connect");
    expect(want("how many visitors did I get")).toBe("visits");
    expect(want("Check my website in Google")).toBe("seo");
    expect(want("add a post about our new cakes")).toBe("social");
    expect(want("Write a newsletter email")).toBe("email");
    expect(want("text back: Hi there, can you fix my leaking tap?")).toBe("reception");
    expect(OWNER.website).toBe("maxxe");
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

describe("Maxxe, the one place to ask", () => {
  it("sends dashboard questions to the right page and leaves website changes alone", () => {
    expect(maxxeShortcut("Show my enquiries", null)?.card).toEqual({ type: "links", links: [{ label: "Open Enquiries", href: "/app/leads" }] });
    expect(maxxeShortcut("Write a blog post", null)?.card).toEqual({ type: "links", links: [{ label: "Open the blog", href: "/app/blog" }] });
    expect(maxxeShortcut("change my password", null)?.card).toEqual({ type: "links", links: [{ label: "Account settings", href: "/app/settings" }] });
    expect(maxxeShortcut("Add a booking form", null)).toBeNull();
    expect(maxxeShortcut("Change my website's headline", null)).toBeNull();
    expect(maxxeShortcut("post on instagram", null)?.body).toMatch(/coming soon/);
  });
});

describe("Maxxe's website work in the chat", () => {
  it("knows when to show the website, themes, a change or a new build", async () => {
    const { websiteWant } = await import("@/lib/employees/chat");
    expect(websiteWant("show me my website")).toBe("show");
    expect(websiteWant("can i see my site")).toBe("show");
    expect(websiteWant("show me some themes")).toBe("look");
    expect(websiteWant("make it look more premium")).toBe("edit");
    expect(websiteWant("change the headline to fresh bread every morning")).toBe("edit");
    expect(websiteWant("make me a new website for a dog groomer in leeds")).toBe("create");
    expect(websiteWant("put my website online")).toBe("publish");
    expect(websiteWant("how many visitors did my website get")).toBe("visits");
  });
});
