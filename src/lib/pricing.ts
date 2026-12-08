/**
 * What each plan shows on the pricing cards. Names, prices and limits live in the plans table
 * (editable from the admin area); the feature lists live here so they can be translated.
 * `soon` marks a feature that isn't built yet, so the card says so instead of over-promising.
 */
export type PlanFeature = { text: string; soon?: boolean };

export const PLAN_FEATURES: Record<string, PlanFeature[]> = {
  free: [{ text: "1 website" }, { text: "AI website builder" }, { text: "Website editor" }, { text: "Caspa branding" }],
  pro: [{ text: "5 websites" }, { text: "Custom domains", soon: true }, { text: "Website hosting" }, { text: "Remove Caspa branding" }],
  agency: [{ text: "30 websites" }, { text: "Custom domains", soon: true }, { text: "Website hosting" }, { text: "White-label branding", soon: true }, { text: "Client management", soon: true }],
  enterprise: [{ text: "Custom website limits" }, { text: "Unlimited team members", soon: true }, { text: "Dedicated support" }, { text: "Custom solutions" }],
};

/** The plan highlighted as "Most popular". */
export const FEATURED_PLAN = "pro";

/** Plans priced by conversation go to the enquiry form instead of checkout. */
export const ENTERPRISE_HREF = "/enterprise";

export type PricedPlan = { id: string; price_pennies: number; custom_pricing?: boolean | null; features?: string[] | null };

export function planFeatures(p: PricedPlan): PlanFeature[] {
  return PLAN_FEATURES[p.id] ?? (p.features ?? []).map((text) => ({ text }));
}

/** Plan prices are stored in cents and shown in US dollars. */
export function usd(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}

/** "$99", "$0" or "Custom" for plans priced by conversation. */
export function planPrice(p: PricedPlan) {
  return p.custom_pricing ? "Custom" : usd(p.price_pennies);
}
