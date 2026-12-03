import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { normalizeSeo, type SeoSettings } from "./seo";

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
  return { id: row.id as string, slug: row.slug as string, showBranding: Boolean(row.show_branding), doc: normalizeDoc(row.document), seo };
});

/** The address this request came in on, used for canonical links and the sitemap. */
export async function requestOrigin() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const safeHost = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? host : "localhost:3000";
  const proto = (h.get("x-forwarded-proto") ?? (safeHost.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  return `${proto === "http" ? "http" : "https"}://${safeHost}`;
}
