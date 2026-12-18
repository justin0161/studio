// Ace's marketing checks: what helps a local business get found and chosen.
// Everything here is worked out from the website and the owner's own data. No guesses.
import { parseAddress } from "@/lib/apps/seo";
import type { BusinessFacts } from "./work";

export type MarketingArea = "seo" | "reach" | "reviews" | "ads" | "local" | "competitors";

export type LocalCheck = {
  id: string;
  label: string;
  /** The same thing as something to do, for "Next up for you: …". */
  todo: string;
  ok: boolean;
  /** What to do about it, in plain words. */
  hint: string;
  /** Where to fix it. */
  fix: "editor" | "seo-app" | "reviews-app" | "publish" | null;
};

export type ReviewStats = { count: number; average: number | null; unanswered: number; recent: number };

/** The town the business is in, from its address. */
export const townOf = (address: string) => parseAddress(address).city;

export function localChecks(f: BusinessFacts, o: { live: boolean; apps: string[]; reviews: number }): LocalCheck[] {
  const town = townOf(f.address);
  const homeTitle = f.pages[0]?.seoTitle ?? "";
  return [
    { id: "live", todo: "publish your website", label: "Your website is live", ok: o.live, fix: "publish",
      hint: "Google can only show a website that's published." },
    { id: "address", todo: "add your address to your website", label: "Your address is on your website", ok: !!f.address.trim(), fix: "editor",
      hint: "Add it to your contact section or footer, so Google knows where you are." },
    { id: "phone", todo: "add your phone number to your website", label: "Your phone number is on your website", ok: !!f.phone.trim(), fix: "editor",
      hint: "People searching nearby often want to call straight away." },
    { id: "hours", todo: "add your opening hours to your website", label: "Your opening hours are on your website", ok: !!f.hours.trim(), fix: "editor",
      hint: "Add them to your contact section. \"Open now\" is one of the most common local searches." },
    { id: "town", todo: "put your town in your Google title", label: "Your town is in your Google title", ok: !!town && homeTitle.toLowerCase().includes(town.toLowerCase()), fix: town ? "seo-app" : "editor",
      hint: town ? `Put "${town}" in your home page's title, so you show up when people search for it.` : f.address.trim() ? "Add your town to your address, like \"12 High Street, Bath\", so I know where you are." : "Add your full address first, so I know which town you're in." },
    { id: "seo", todo: "switch on SEO Booster", label: "Google gets your business details", ok: o.apps.includes("seo"), fix: "seo-app",
      hint: "Switch on SEO Booster. It tells Google your business type, address, phone and hours." },
    { id: "reviews-on", todo: "switch on Reviews", label: "Customers can review you on your website", ok: o.apps.includes("reviews"), fix: "reviews-app",
      hint: "Switch on Reviews to collect star ratings and show them off." },
    { id: "reviews-5", todo: "ask happy customers for reviews", label: "You have 5 or more reviews", ok: o.reviews >= 5, fix: null,
      hint: "Ask your happy customers. I've written a message you can send them below." },
  ];
}

export function reviewStats(rows: { rating: number; reply: string | null; created_at: string }[], now = new Date()): ReviewStats {
  const month = now.getTime() - 30 * 86400000;
  const rated = rows.filter((r) => r.rating >= 1 && r.rating <= 5);
  return {
    count: rated.length,
    average: rated.length ? Math.round((rated.reduce((a, r) => a + r.rating, 0) / rated.length) * 10) / 10 : null,
    unanswered: rated.filter((r) => !r.reply).length,
    recent: rated.filter((r) => new Date(r.created_at).getTime() >= month).length,
  };
}

/** A friendly text or email asking a happy customer for a review. */
export function reviewAsk(business: string, link: string): string {
  const name = business.trim() || "us";
  return link
    ? `Hi! Thank you for choosing ${name}. If you were happy, would you leave us a quick review? It takes a minute and really helps a small business like ours: ${link}`
    : `Hi! Thank you for choosing ${name}. If you were happy, would you leave us a quick review? It really helps a small business like ours.`;
}

