import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";
import { checkPlan, OWNER_IMAGE, type SocialPiece, type SocialPlan } from "@/lib/employees/social";
import { hasAiTeam } from "@/lib/employees/roster";
import { ACCOUNT_COLS, platformInfo, type SocialAccount } from "@/lib/social/platforms";
import { postTo } from "@/lib/social/store";
import { postText, retryAt } from "@/lib/social/schedule";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const MAX_TRIES = 3;
const BATCH = 10;

/** Only the scheduler, which knows the shared secret (CRON_SECRET), may run this. */
function allowed(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 32) return false;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Row = { id: string; workspace_id: string; site_id: string; work_id: string; piece_id: string; attempts: number };

/**
 * Ziggy posts what's due. Called every minute by the database's scheduler (pg_cron), only when
 * something is waiting. Each post is claimed before it's sent, so two runs never post it twice.
 */
async function run(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  if (!hasAdminKey()) return NextResponse.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 503 });
  const db = createAdminClient();
  const now = new Date();

  // A run that crashed part way leaves posts "posting": after 15 minutes they go back in line.
  await db.from("social_queue").update({ status: "pending", updated_at: now.toISOString() })
    .eq("status", "posting").lt("updated_at", new Date(now.getTime() - 15 * 60_000).toISOString());

  const { data: due } = await db.from("social_queue").select("id,workspace_id,site_id,work_id,piece_id,attempts")
    .eq("status", "pending").lte("due_at", now.toISOString()).order("due_at").limit(BATCH);
  const out: { id: string; status: string }[] = [];

  for (const row of (due ?? []) as Row[]) {
    // Claim it: only one run gets this row.
    const { data: claimed } = await db.from("social_queue").update({ status: "posting", attempts: row.attempts + 1, updated_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "pending").select("id");
    if (!claimed?.length) continue;
    const finish = async (status: "done" | "failed" | "pending", error = "", dueAt?: string) => {
      await db.from("social_queue").update({ status, error: error.slice(0, 1000), updated_at: new Date().toISOString(), ...(dueAt ? { due_at: dueAt } : {}) }).eq("id", row.id);
      out.push({ id: row.id, status });
    };
    try {
      // Still on a plan with Ziggy?
      const { data: ws } = await db.from("workspaces").select("plan_id,points_plan_until").eq("id", row.workspace_id).maybeSingle();
      const expired = ws?.points_plan_until && new Date(ws.points_plan_until) < now;
      const { data: plan } = ws && !expired ? await db.from("plans").select("app_level").eq("id", ws.plan_id).maybeSingle() : { data: null };
      if (!plan || !hasAiTeam(plan)) { await finish("failed", "Ziggy posts by himself on the Business plan. Upgrade, then approve it again."); continue; }

      const { data: work } = await db.from("employee_work").select("result").eq("id", row.work_id).eq("workspace_id", row.workspace_id).maybeSingle();
      const saved = work ? (checkPlan(work.result, 99, true) as SocialPlan | null) : null;
      const piece = saved?.pieces.find((p) => p.id === row.piece_id);
      if (!saved || !piece || piece.status !== "approved" || !piece.accounts?.length) { await finish("done", "Nothing to post any more."); continue; }
      // Never post something days late (for example after posting was switched off for a while).
      const { data: q } = await db.from("social_queue").select("due_at").eq("id", row.id).maybeSingle();
      if (q && now.getTime() - new Date(q.due_at).getTime() > 24 * 3_600_000 && row.attempts === 0) { await finish("failed", "It missed its time by more than a day, so Ziggy didn't post it. Pick a new time to post it."); continue; }

      const done = new Set((piece.published ?? []).map((x) => x.account));
      const { data: accRows } = await db.from("social_accounts").select(ACCOUNT_COLS).eq("workspace_id", row.workspace_id).eq("site_id", row.site_id).in("id", piece.accounts.filter((a) => !done.has(a)));
      const accounts = (accRows ?? []) as SocialAccount[];
      const image = piece.image && OWNER_IMAGE.test(piece.image) ? piece.image : undefined;
      const published = [...(piece.published ?? [])];
      const problems: string[] = [];
      if (!accounts.length) problems.push("The accounts it was meant for aren't connected any more.");
      for (const a of accounts) {
        const info = platformInfo(a.platform)!;
        if (a.status === "expired") { problems.push(`${info.label}: sign in again to keep it connected.`); continue; }
        if (!info.canPost) { problems.push(`${info.label} doesn't let apps post for you yet.`); continue; }
        if (info.needsMedia && !image) { problems.push(`${info.label} posts need a picture.`); continue; }
        const r = await postTo(db, row.workspace_id, a, { text: postText(piece, a.platform).slice(0, info.max), image });
        if (r.ok) published.push({ account: a.id, url: r.url, at: new Date().toISOString() });
        else problems.push(`${info.label}: ${r.error}`);
      }

      // Write down where it went. Re-read first, so an edit made a moment ago isn't lost.
      const { data: fresh } = await db.from("employee_work").select("result").eq("id", row.work_id).maybeSingle();
      const latest = fresh ? (checkPlan(fresh.result, 99, true) as SocialPlan | null) : null;
      if (latest && published.length > (piece.published ?? []).length) {
        const all = new Set(published.map((x) => x.account));
        const everywhere = piece.accounts.every((a) => all.has(a));
        const pieces = latest.pieces.map((p): SocialPiece => (p.id !== piece.id ? p : {
          ...p, published: published.slice(-12),
          ...(everywhere ? { status: "posted" as const, postedAt: new Date().toISOString() } : {}),
        }));
        await db.from("employee_work").update({ result: { ...latest, pieces }, updated_at: new Date().toISOString() }).eq("id", row.work_id);
      }

      if (!problems.length) await finish("done");
      else if (row.attempts + 1 < MAX_TRIES && accounts.some((a) => a.status !== "expired")) await finish("pending", problems.join(" "), retryAt(now, row.attempts + 1));
      else await finish("failed", problems.join(" "));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      await finish(row.attempts + 1 < MAX_TRIES ? "pending" : "failed", msg, row.attempts + 1 < MAX_TRIES ? retryAt(now, row.attempts + 1) : undefined);
    }
  }
  return NextResponse.json({ ran: out.length, results: out });
}

export const POST = run;
export const GET = run;
