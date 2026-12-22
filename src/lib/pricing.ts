/**
 * What each plan shows on the pricing cards. Names, prices and limits live in the plans table
 * (editable from the admin area); the feature lists live here so they can be translated.
 * `soon` marks a feature that isn't built yet, so the card says so instead of over-promising.
 */
import { ONE_WEBSITE, TEAM_ON } from "@/lib/features";
export type PlanFeature = { text: string; soon?: boolean };

export const PLAN_FEATURES: Record<string, PlanFeature[]> = {
  free: [{ text: "1 website at a time" }, { text: "Free yourname.caspa.website address" }, { text: "3 AI generations a month" }, { text: "Every app, including workflows" }, { text: "2,000 visits a month" }, { text: "Maxxe branding" }],
  starter: [{ text: "1 website at a time" }, { text: "Your own domain", soon: true }, { text: "No Maxxe branding" }, { text: "20 AI generations a month" }, { text: "Every app, including workflows" }, { text: "25,000 visits a month" }, { text: "Email support" }],
  business: [{ text: "Your AI team: 7 AI employees" }, { text: "3 websites at a time" }, { text: "Your own domains", soon: true }, { text: "Every app: bookings, events and more" }, { text: "60 AI generations a month" }, { text: "100,000 visits a month" }, { text: "3 team members", soon: true }, { text: "Priority email support" }],
  agency: [{ text: "Your AI team: 7 AI employees" }, { text: "25 client websites at a time" }, { text: "Extra websites $5 each", soon: true }, { text: "White-label branding", soon: true }, { text: "Client handover tools", soon: true }, { text: "300 AI generations a month, shared" }, { text: "500,000 visits a month, shared" }, { text: "10 team members", soon: true }],
  enterprise: [{ text: "Custom website and visit limits" }, { text: "Unlimited team members", soon: true }, { text: "Dedicated support" }, { text: "Custom contract and invoicing" }],
  // Retired, but still shown to workspaces that are on it.
  pro: [{ text: "5 websites at a time" }, { text: "Custom domains", soon: true }, { text: "Every app" }, { text: "Remove Maxxe branding" }],
};

/** The plan highlighted on the pricing cards. */
export const FEATURED_PLAN = "starter";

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

/** Plan prices are stored in cents and shown in US dollars. */
export function usd(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}

/** "$99", "$0" or "Custom" for plans priced by conversation. */
export function planPrice(p: PricedPlan) {
  return p.custom_pricing ? "Custom" : usd(p.price_pennies);
}

/** How many months paying yearly saves, rounded (0 when it saves nothing). */
export function freeMonths(p: PricedPlan) {
  if (p.custom_pricing || !p.price_pennies || !p.price_yearly_pennies) return 0;
  return Math.max(0, Math.round(12 - p.price_yearly_pennies / p.price_pennies));
}

/** "$290", or null when a plan has no yearly price. */
export function yearlyPrice(p: PricedPlan) {
  return p.custom_pricing || !p.price_yearly_pennies ? null : usd(p.price_yearly_pennies);
}

/** "or $290 a year (2 months free)", or null when a plan has no yearly price. */
export function yearlyNote(p: PricedPlan) {
  const y = yearlyPrice(p);
  if (!y) return null;
  const m = freeMonths(p);
  return m === 1 ? `or ${y} a year (1 month free)` : m > 1 ? `or ${y} a year (${m} months free)` : `or ${y} a year`;
}
