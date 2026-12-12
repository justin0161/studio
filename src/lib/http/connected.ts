import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fromConnectedSite } from "@/lib/connect";

// Shared start for requests from the install code on a connected website: the body is sent as
// text (no CORS preflight), and the Origin must be the website the owner connected and verified.
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cors(origin: string | null): Record<string, string> {
  return origin ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" } : {};
}

export const preflight = (req: Request) => new NextResponse(null, { status: 204, headers: cors(req.headers.get("origin")) });

export async function readConnected(req: Request): Promise<{ res: NextResponse } | { body: Record<string, unknown>; siteId: string; origin: string; supabase: Awaited<ReturnType<typeof createClient>> }> {
  const origin = req.headers.get("origin");
  const json = (error: string, status: number) => ({ res: NextResponse.json({ error }, { status, headers: cors(origin) }) });
  let body: Record<string, unknown>;
  try { body = JSON.parse((await req.text()).slice(0, 20000)); } catch { return json("Invalid request", 400); }
  if (!body || typeof body !== "object") return json("Invalid request", 400);
  const siteId = typeof body.siteId === "string" && UUID.test(body.siteId) ? body.siteId : "";
  if (!siteId) return json("Invalid request", 400);
  const supabase = await createClient();
  const { data: url } = await supabase.rpc("get_connected_url", { p_site: siteId });
  if (typeof url !== "string") return json("This website isn't connected yet.", 404);
  if (!origin || !fromConnectedSite(origin, url)) return json("Bad origin", 403);
  return { body, siteId, origin, supabase };
}
