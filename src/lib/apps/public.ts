import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { normalizeSeo, type SeoSettings } from "./seo";
import { normalizeBookings } from "./bookings";
import { normalizeReviews, normalizeSummary } from "./reviews";
import { normalizeSignups } from "./signups";

/** A published site plus the settings of its switched-on apps, loaded once per request. */
export const loadPublicSite = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return null;
  const supabase = await createClient();
  const [{ data }, { data: apps }] = await Promise.all([
    supabase.rpc("get_published_site", { p_slug: slug }),
    supabase.rpc("get_published_apps", { p_slug: slug }),
  ]);
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return null;
  const a = (apps && typeof apps === "object" ? apps : {}) as Record<string, unknown>;
  const seo: SeoSettings | null = a.seo ? normalizeSeo(a.seo) : null;
  // Only published reviews are ever loaded, and only while the Reviews app is switched on.
  const reviews = a.reviews ? { settings: normalizeReviews(a.reviews), summary: normalizeSummary((await supabase.rpc("get_published_reviews", { p_slug: slug })).data) } : null;
  return {
    id: row.id as string, slug: row.slug as string, showBranding: Boolean(row.show_branding), doc: normalizeDoc(row.document), seo,
    bookings: a.bookings ? normalizeBookings(a.bookings) : null,
    signups: a.signups ? normalizeSignups(a.signups) : null,
    reviews,
  };
});

/** The address this request came in on, used for canonical links and the sitemap. */
export async function requestOrigin() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const safeHost = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? host : "localhost:3000";
  const proto = (h.get("x-forwarded-proto") ?? (safeHost.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  return `${proto === "http" ? "http" : "https"}://${safeHost}`;
}
