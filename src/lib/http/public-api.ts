import "server-only";
import { NextResponse } from "next/server";
import { sameOrigin } from "./origin";
import { loadPublicSite } from "@/lib/apps/public";

// Shared start for the visitor-facing app endpoints on published websites:
// same-origin check, JSON body, bot honeypot and the published site.
const SLUG = /^[a-z0-9-]{3,48}$/;
export const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status });
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Site = NonNullable<Awaited<ReturnType<typeof loadPublicSite>>>;
export async function readVisitorRequest(req: Request): Promise<{ res: NextResponse } | { body: Record<string, unknown>; site: Site } | { bot: true }> {
  if (!sameOrigin(req)) return { res: fail("Bad origin", 403) };
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return { res: fail("Invalid request") }; }
  if (!body || typeof body !== "object") return { res: fail("Invalid request") };
  if (body.company_website) return { bot: true };
  const slug = str(body.slug, 48);
  if (!SLUG.test(slug)) return { res: fail("Invalid request") };
  const site = await loadPublicSite(slug);
  if (!site) return { res: fail("This website isn't available.", 404) };
  return { body, site };
}
export const busy = (msg: string) => fail(msg, 429);
