import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEdit, getContext } from "@/lib/data";
import { getWorkspaceSites } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { hasAiTeam } from "@/lib/employees/roster";
import { isProvider } from "@/lib/social/platforms";
import { exchange, providerReady } from "@/lib/social/providers";
import { loadAccounts, saveFound, syncOne } from "@/lib/social/store";

const COOKIE = "ghozio_social_oauth";
const to = (req: Request, q: string) => NextResponse.redirect(new URL(`/app/employees/social?tab=accounts&${q}`, req.url));

/** The platform sends the owner back here after they sign in: keep the accounts they chose. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const url = new URL(req.url);
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/api/social" });
  const fail = (m: string) => to(req, `social_error=${encodeURIComponent(m)}`);

  let saved: { state?: string; provider?: string; site?: string; verifier?: string } = {};
  try { saved = raw ? JSON.parse(raw) : {}; } catch { /* ignore */ }
  if (url.searchParams.get("error")) return fail("You didn't finish signing in, so nothing was connected.");
  const code = url.searchParams.get("code") ?? "";
  if (!isProvider(provider) || saved.provider !== provider || !saved.state || saved.state !== url.searchParams.get("state") || !code) {
    return fail("That sign-in link has run out. Please try again.");
  }
  if (!providerReady(provider)) return fail("Connecting this platform is coming soon.");

  const ctx = await getContext();
  if (!canEdit(ctx.role) || !hasAiTeam(ctx.plan)) return fail("You can't connect accounts to this workspace.");
  const sites = await getWorkspaceSites();
  if (!saved.site || !sites.some((s) => s.id === saved.site)) return fail("Choose a website first.");

  try {
    const found = await exchange(provider, code, `${url.origin}/api/social/callback/${provider}`, saved.verifier ?? "");
    if (!found.length) {
      return fail(provider === "meta"
        ? "No Facebook Page was shared. Instagram connects through a Facebook Page: choose your Page when you sign in."
        : "No account was shared. Please try again.");
    }
    const supabase = await createClient();
    const ids = await saveFound(supabase, ctx, saved.site, found);
    // Get the numbers straight away, so the owner sees them on arrival.
    const accounts = (await loadAccounts(supabase, ctx.workspace.id, saved.site)).filter((a) => ids.includes(a.id));
    await Promise.all(accounts.map((a) => syncOne(supabase, ctx, a)));
    return to(req, `connected=${ids.length}`);
  } catch (e) {
    return fail(e instanceof Error ? e.message.slice(0, 200) : "Signing in didn't work. Please try again.");
  }
}
