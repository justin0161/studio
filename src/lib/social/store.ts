import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { seal, unseal } from "./crypto";
import { ProviderError, publish, refreshAccess, syncAccount, type Found, type Outgoing } from "./providers";
import { ACCOUNT_COLS, cleanPosts, cleanStats, platformInfo, type SocialAccount, type StatDay } from "./platforms";

/** The connected accounts for a website (no tokens). */
export async function loadAccounts(supabase: SupabaseClient, workspaceId: string, siteId: string): Promise<SocialAccount[]> {
  const { data } = await supabase.from("social_accounts").select(ACCOUNT_COLS).eq("workspace_id", workspaceId).eq("site_id", siteId).order("created_at");
  return ((data ?? []) as SocialAccount[]).map((a) => ({ ...a, stats: cleanStats(a.stats), posts: cleanPosts(a.posts) }));
}

/** The daily numbers for the last 90 days, for the growth chart. */
export async function loadStatDays(supabase: SupabaseClient, workspaceId: string, ids: string[]): Promise<StatDay[]> {
  if (!ids.length) return [];
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
  const { data } = await supabase.from("social_stats").select("account_id,day,followers,likes,views").eq("workspace_id", workspaceId).in("account_id", ids).gte("day", since).order("day");
  return (data ?? []) as StatDay[];
}

/** Keep the accounts found after signing in. Signing in again updates them (and their tokens). */
export async function saveFound(supabase: SupabaseClient, ctx: AppContext, siteId: string, found: Found[]): Promise<string[]> {
  const ids: string[] = [];
  for (const f of found) {
    if (!f.external_id || !f.access) continue;
    const { data: row, error } = await supabase.from("social_accounts").upsert({
      workspace_id: ctx.workspace.id, site_id: siteId, platform: f.platform, external_id: f.external_id.slice(0, 200),
      name: f.name.slice(0, 200), handle: f.handle.slice(0, 200), avatar_url: /^https:\/\//.test(f.avatar_url) ? f.avatar_url.slice(0, 2000) : "",
      url: /^https:\/\//.test(f.url) ? f.url.slice(0, 2000) : "", status: "ok", error: "", created_by: ctx.userId,
    }, { onConflict: "site_id,platform,external_id" }).select("id").single();
    if (error || !row) continue;
    await supabase.from("social_tokens").upsert({
      account_id: row.id, workspace_id: ctx.workspace.id, access: seal(f.access), refresh: seal(f.refresh), expires_at: f.expires_at, extra: f.extra, updated_at: new Date().toISOString(),
    });
    ids.push(row.id);
  }
  return ids;
}

type Live = { account: SocialAccount; access: string; extra: Record<string, string> };

/** A working access token for an account, refreshed when it's about to run out. */
async function liveToken(supabase: SupabaseClient, workspaceId: string, account: SocialAccount): Promise<Live> {
  const { data: t } = await supabase.from("social_tokens").select("access,refresh,expires_at,extra").eq("account_id", account.id).eq("workspace_id", workspaceId).maybeSingle();
  if (!t) throw new ProviderError("Sign in again to keep this account connected.", true);
  let access = unseal(t.access);
  const extra = (t.extra ?? {}) as Record<string, string>;
  if (!access) throw new ProviderError("Sign in again to keep this account connected.", true);
  const soon = t.expires_at && new Date(t.expires_at).getTime() < Date.now() + 5 * 60_000;
  if (soon) {
    const r = await refreshAccess(platformInfo(account.platform)!.provider, unseal(t.refresh));
    access = r.access;
    await supabase.from("social_tokens").update({ access: seal(r.access), refresh: seal(r.refresh), expires_at: r.expires_at, updated_at: new Date().toISOString() }).eq("account_id", account.id);
  }
  return { account, access, extra };
}

async function markProblem(supabase: SupabaseClient, id: string, e: unknown) {
  const expired = e instanceof ProviderError && e.expired;
  const msg = e instanceof Error ? e.message : "Something went wrong.";
  await supabase.from("social_accounts").update({ status: expired ? "expired" : "error", error: msg.slice(0, 500) }).eq("id", id);
  return { expired, msg };
}

/** Fetch the latest numbers and posts for one account, and keep today's numbers for the growth chart. */
export async function syncOne(supabase: SupabaseClient, ctx: AppContext, account: SocialAccount): Promise<SocialAccount> {
  try {
    const live = await liveToken(supabase, ctx.workspace.id, account);
    const s = await syncAccount(account.platform, account.external_id, live.access, live.extra);
    const patch = {
      stats: s.stats, posts: s.posts, synced_at: new Date().toISOString(), status: "ok" as const, error: "",
      ...(s.name ? { name: s.name.slice(0, 200) } : {}), ...(s.avatar_url && /^https:\/\//.test(s.avatar_url) ? { avatar_url: s.avatar_url.slice(0, 2000) } : {}),
    };
    await supabase.from("social_accounts").update(patch).eq("id", account.id);
    const likes = s.stats.likes ?? (s.posts.some((p) => p.likes != null) ? s.posts.reduce((x, p) => x + (p.likes ?? 0), 0) : null);
    await supabase.from("social_stats").upsert({
      account_id: account.id, workspace_id: ctx.workspace.id, day: new Date().toISOString().slice(0, 10),
      followers: s.stats.followers ?? null, following: s.stats.following ?? null, posts: s.stats.posts ?? null, likes, views: s.stats.views ?? null,
    });
    return { ...account, ...patch };
  } catch (e) {
    const { expired, msg } = await markProblem(supabase, account.id, e);
    return { ...account, status: expired ? "expired" : "error", error: msg };
  }
}

/** Sync accounts that haven't been synced in the last `maxAgeMin` minutes. */
export async function syncStale(supabase: SupabaseClient, ctx: AppContext, accounts: SocialAccount[], maxAgeMin = 60): Promise<SocialAccount[]> {
  const cut = Date.now() - maxAgeMin * 60_000;
  return Promise.all(accounts.map((a) => (a.status !== "expired" && (!a.synced_at || new Date(a.synced_at).getTime() < cut) ? syncOne(supabase, ctx, a) : a)));
}

/** Post to one account for the owner. */
export async function postTo(supabase: SupabaseClient, ctx: AppContext, account: SocialAccount, o: Outgoing): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    const live = await liveToken(supabase, ctx.workspace.id, account);
    const url = await publish(account.platform, account.external_id, account.handle, live.access, live.extra, o);
    return { ok: true, url };
  } catch (e) {
    if (e instanceof ProviderError && e.expired) await markProblem(supabase, account.id, e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}
