import { NextResponse } from "next/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_URL } from "@/lib/config";
import { AI_TEAM_PLAN, hasAiTeam } from "@/lib/employees/roster";
import { isAccountPlatform, platformInfo } from "@/lib/social/platforms";
import { loadAccounts, postTo, syncOne } from "@/lib/social/store";

const err = (status: number, error: string) => NextResponse.json({ error }, { status });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ziggy's connected accounts. Actions: "sync" (fetch the latest numbers), "disconnect", and
 * "publish" (post now to the accounts the owner picked; only when the owner presses the button).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return err(403, "Bad origin");
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return err(403, "You have view-only access.");
  if (!hasAiTeam(ctx.plan)) return err(402, `Ziggy comes with the ${AI_TEAM_PLAN} plan.`);
  const site = await getCurrentSite();
  if (!site) return err(400, "Create a website first.");
  let b: Record<string, unknown>;
  try { b = (await req.json()) ?? {}; } catch { return err(400, "Invalid request"); }
  const supabase = await createClient();
  const accounts = await loadAccounts(supabase, ctx.workspace.id, site.id);
  const ids = (Array.isArray(b.ids) ? b.ids : typeof b.id === "string" ? [b.id] : []).filter((x): x is string => typeof x === "string" && UUID.test(x));
  const picked = ids.length ? accounts.filter((a) => ids.includes(a.id)) : accounts;

  if (b.action === "sync") {
    const fresh = await Promise.all(picked.map((a) => syncOne(supabase, ctx, a)));
    return NextResponse.json({ accounts: accounts.map((a) => fresh.find((f) => f.id === a.id) ?? a) });
  }

  if (b.action === "disconnect") {
    if (picked.length !== 1 || !ids.length) return err(400, "Choose an account.");
    const { error } = await supabase.from("social_accounts").delete().eq("id", picked[0].id).eq("workspace_id", ctx.workspace.id);
    if (error) return err(500, "Couldn't disconnect it. Try again.");
    return NextResponse.json({ ok: true });
  }

  if (b.action === "publish") {
    if (!ids.length || !picked.length) return err(400, "Choose where to post it.");
    const text = typeof b.text === "string" ? b.text.trim().slice(0, 63000) : "";
    const link = typeof b.link === "string" && /^https:\/\/[^\s"'<>]{3,2000}$/.test(b.link) ? b.link : undefined;
    // Pictures must be ones uploaded to this website's own storage, so the platforms can fetch them.
    const prefix = `${SUPABASE_URL}/storage/v1/object/public/site-assets/${ctx.workspace.id}/${site.id}/social/`;
    const image = typeof b.image === "string" && b.image.startsWith(prefix) && !/[\s"'<>]|\.\./.test(b.image) ? b.image : undefined;
    // Ziggy's version of the post for each platform, where the owner made them.
    const raw = b.versions && typeof b.versions === "object" ? (b.versions as Record<string, unknown>) : {};
    const versions = new Map(Object.entries(raw).filter(([k, v]) => isAccountPlatform(k) && typeof v === "string" && v.trim()).map(([k, v]) => [k, (v as string).trim()]));
    if (!text && !image && !versions.size) return err(400, "Write something or add a picture first.");
    const results = [];
    for (const a of picked) {
      const info = platformInfo(a.platform)!;
      if (!info.canPost) { results.push({ id: a.id, ok: false, error: `${info.label} doesn't let apps post for you yet. Download it and post it in the ${info.label} app.` }); continue; }
      if (info.needsMedia && !image) { results.push({ id: a.id, ok: false, error: `${info.label} posts need a picture.` }); continue; }
      const r = await postTo(supabase, ctx.workspace.id, a, { text: (versions.get(a.platform) ?? text).slice(0, info.max), image, link });
      results.push({ id: a.id, ...r });
    }
    return NextResponse.json({ results });
  }

  return err(400, "Unknown action");
}
