import { generateDemoSite } from "./demo-generator";
import { polishSite } from "./quality";
import type { SiteDoc } from "./schema";

/**
 * Real sites made by Work Office App's own generator (no mock-ups), used as inspiration in the app.
 * Each entry's prompt is exactly what "Make one like this" pre-fills.
 */
export const SHOWCASE = [
  { label: "Bakery", prompt: "A neighbourhood bakery in Brighton selling sourdough, pastries and celebration cakes" },
  { label: "Barbershop", prompt: "A traditional barbershop in Glasgow doing skin fades, beard trims and hot towel shaves" },
  { label: "Dental practice", prompt: "A friendly family dental practice in Leeds offering check-ups, hygiene and Invisalign" },
  { label: "Yoga studio", prompt: "A calm yoga and pilates studio in Bath with beginners classes and a weekly timetable" },
  { label: "Florist", prompt: "An independent florist in York making wedding flowers, bouquets and seasonal wreaths" },
  { label: "Photographer", prompt: "A wedding and portrait photographer in the Cotswolds with a portfolio and packages" },
] as const;

let cache: { label: string; prompt: string; doc: SiteDoc }[] | null = null;

export function showcaseSites() {
  cache ??= SHOWCASE.map((s) => ({ ...s, doc: polishSite(generateDemoSite({ prompt: s.prompt }), { structural: true }).doc }));
  return cache;
}
