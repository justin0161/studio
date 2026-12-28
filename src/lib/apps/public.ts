import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { SITES, siteHref, siteNameFromHost } from "@/lib/domains";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { normalizeSeo, type SeoSettings } from "./seo";
import { addDays, dateIn, normalizeBookings } from "./bookings";
import { bookingDays, overrideMap } from "@/lib/calendar";
import { normalizeReviews, normalizeSummary } from "./reviews";
import { normalizeSignups } from "./signups";
import { normalizeBlog, normalizeDirectory, normalizeEvents, normalizeItems, normalizeJobs, normalizeProperties, normalizeSaas, normalizeStore, type CollectionApp } from "./collections";
import type { PublicApps } from "./site-pages";
import { SAAS_ENABLED, STORE_ENABLED } from "./catalog";
import { normalizeWhatsApp } from "./whatsapp";
import { normalizeAnnouncement } from "./announcement";
import { normalizePopups } from "./popups";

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
  // Days the owner closed, marked busy or gave special hours in the calendar.
  let bookings = a.bookings ? normalizeBookings(a.bookings) : null;
  if (bookings) {
    const today = dateIn(Date.now(), bookings.timezone);
    const { data: days } = await supabase.rpc("get_calendar_days", { p_site: row.id, p_from: addDays(today, -1), p_to: addDays(today, 62) });
    bookings = { ...bookings, days: bookingDays(overrideMap(days as unknown[] | null)) };
  }
  const reviews = a.reviews ? { settings: normalizeReviews(a.reviews), summary: normalizeSummary((await supabase.rpc("get_published_reviews", { p_slug: slug })).data) } : null;
  return {
    id: row.id as string, slug: row.slug as string, name: String(row.name ?? ""),
    /** For a connected website (built elsewhere): where it really lives. */
    externalUrl: typeof row.external_url === "string" && /^https?:\/\//.test(row.external_url) ? (row.external_url as string) : null,
    showBranding: Boolean(row.show_branding), doc: normalizeDoc(row.document), seo,
    bookings,
    signups: a.signups ? normalizeSignups(a.signups) : null,
    whatsapp: a.whatsapp ? normalizeWhatsApp(a.whatsapp) : null,
    announcement: a.announcement ? normalizeAnnouncement(a.announcement) : null,
    popups: a.popups ? normalizePopups(a.popups) : null,
    reviews,
    apps: {
      store: STORE_ENABLED && a.store ? normalizeStore(a.store) : null,
      // Listings (directory and properties) are switched off: live websites show none.
      directory: null as ReturnType<typeof normalizeDirectory> | null,
      properties: null as ReturnType<typeof normalizeProperties> | null,
      saas: SAAS_ENABLED && a.saas ? normalizeSaas(a.saas) : null,
      events: a.events ? normalizeEvents(a.events) : null,
      jobs: a.jobs ? normalizeJobs(a.jobs) : null,
      // The blog is switched off for now: live websites show no blog pages, menu link or feed.
      blog: null as ReturnType<typeof normalizeBlog> | null,
    } satisfies PublicApps,
  };
});

/** The published products, listings, properties, posts, events or jobs of a switched-on app. */
export const loadAppItems = cache(async (slug: string, app: CollectionApp) => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_app_items", { p_slug: slug, p_app: app });
  return normalizeItems(data);
});

/** The address this request came in on, used for canonical links and the sitemap. */
export async function requestOrigin() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const safeHost = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? host : "localhost:3000";
  const proto = (h.get("x-forwarded-proto") ?? (safeHost.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  return `${proto === "http" ? "http" : "https"}://${safeHost}`;
}

/** The full address of a website's home page, for canonical links, sharing cards and the sitemap. */
export async function siteBaseUrl(slug: string) {
  return SITES ? siteHref(slug) : `${await requestOrigin()}/s/${slug}`;
}

/** The path prefix for links inside a website: "" on its own address, "/s/<name>" otherwise. */
export async function sitePathBase(slug: string) {
  const h = await headers();
  return siteNameFromHost(h.get("x-forwarded-host") ?? h.get("host") ?? "") === slug ? "" : `/s/${slug}`;
}

/** The time this request is being served, so a page renders with one consistent "now". */
export const requestTime = cache(() => Date.now());
