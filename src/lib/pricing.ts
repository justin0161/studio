/**
 * What each plan shows on the pricing cards. Names, prices and limits live in the plans table
 * (editable from the admin area); the feature lists live here so they can be translated.
 * `soon` marks a feature that isn't built yet, so the card says so instead of over-promising.
 */
import { ONE_WEBSITE, TEAM_ON } from "@/lib/features";
export type PlanFeature = { text: string; soon?: boolean };

export const PLAN_FEATURES: Record<string, PlanFeature[]> = {
  free: [{ text: "1 website" }, { text: "Free web address: yourname.caspa.website" }, { text: "Maxxe builds and edits it for you" }, { text: "Every app included" }, { text: "3 AI requests a month" }, { text: "Up to 2,000 visits a month" }, { text: "Small Maxxe badge on your site" }],
  starter: [{ text: "Everything in Free" }, { text: "Your own domain name", soon: true }, { text: "No Maxxe badge" }, { text: "20 AI requests a month" }, { text: "Up to 25,000 visits a month" }, { text: "Email support" }],
  business: [{ text: "Everything in Starter" }, { text: "Up to 3 websites" }, { text: "60 AI requests a month" }, { text: "Up to 100,000 visits a month" }, { text: "Priority support" }],
  // No longer on sale, but still shown to workspaces that are on them.
  agency: [{ text: "25 client websites at a time" }, { text: "Every app" }, { text: "300 AI requests a month, shared" }],
  enterprise: [{ text: "Custom website and visit limits" }, { text: "Dedicated support" }, { text: "Custom contract and invoicing" }],
  pro: [{ text: "5 websites at a time" }, { text: "Every app" }, { text: "No Maxxe badge" }],
};

/** The plan highlighted on the pricing cards. */
export const FEATURED_PLAN = "starter";

/** What each plan is for, in one line under its name. */
export const PLAN_FOR: Record<string, string> = {
  free: "Try it and get online today",
  starter: "For your business, on your own name",
  business: "For growing businesses that want it all",
};

/** Plans priced by conversation go to the enquiry form instead of checkout. */
export const ENTERPRISE_HREF = "/enterprise";

export type PricedPlan = { id: string; price_pennies: number; price_yearly_pennies?: number | null; custom_pricing?: boolean | null; features?: string[] | null };

export function planFeatures(p: PricedPlan): PlanFeature[] {
  const list = PLAN_FEATURES[p.id] ?? (p.features ?? []).map((text) => ({ text }));
  return list
    .filter((f) => TEAM_ON || !f.text.startsWith("Your AI team"))
    // With one website per account, no plan promises more than one.
    .map((f) => (ONE_WEBSITE && /^\d+ (client )?websites at a time$/.test(f.text) ? { text: "1 website at a time" } : f));
}

/** Plan prices are stored in pence and shown in pounds. */
export function gbp(pence: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);
}

/** "£12", "£0" or "Custom" for plans priced by conversation. */
export function planPrice(p: PricedPlan) {
  return p.custom_pricing ? "Custom" : gbp(p.price_pennies);
}

/** How many months paying yearly saves, rounded (0 when it saves nothing). */
export function freeMonths(p: PricedPlan) {
  if (p.custom_pricing || !p.price_pennies || !p.price_yearly_pennies) return 0;
  return Math.max(0, Math.round(12 - p.price_yearly_pennies / p.price_pennies));
}

/** "£120", or null when a plan has no yearly price. */
export function yearlyPrice(p: PricedPlan) {
  return p.custom_pricing || !p.price_yearly_pennies ? null : gbp(p.price_yearly_pennies);
}

/** "or £120 a year (2 months free)", or null when a plan has no yearly price. */
export function yearlyNote(p: PricedPlan) {
  const y = yearlyPrice(p);
  if (!y) return null;
  const m = freeMonths(p);
  return m === 1 ? `or ${y} a year (1 month free)` : m > 1 ? `or ${y} a year (${m} months free)` : `or ${y} a year`;
}
