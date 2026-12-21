import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, PageHeader, Stat, Alert } from "@/components/ui";
import { notFound } from "next/navigation";
import { adminPanelAccess, maskEmail, maskName } from "@/lib/admin/page-access";
import { getContext, type Plan } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { daysAgo, formatDate, timeAgo } from "@/lib/utils";
import { usd } from "@/lib/pricing";
import { AdminToggle, AiSettingsForm, PlanEditor, WorkspacePlanSelect } from "./AdminControls";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const ctx = await getContext();
  const access = await adminPanelAccess();
  if (!access) notFound();
  const { db: supabase, admin } = access;
  // Everyone can use the panel for now, but only admins see people's names, emails and messages.
  const email = (e: string | null | undefined) => (admin ? e ?? "" : maskEmail(e));
  const name = (n: string | null | undefined) => (admin ? n ?? "" : maskName(n));
  const [{ data: overview }, { data: plans }, { data: users }, { data: workspaces }, { data: ai }, { data: errors }, { data: settings }, { data: audit }, { data: feedback }, { data: enquiries }] = await Promise.all([
    supabase.rpc("admin_overview"),
    supabase.from("plans").select("*").order("sort"),
    supabase.from("profiles").select("id,email,full_name,is_admin,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("workspaces").select("id,name,plan_id,created_at,owner_id").order("created_at", { ascending: false }).limit(200),
    supabase.from("ai_usage").select("model,demo,cost_usd,input_tokens,output_tokens,success,created_at,kind").gte("created_at", daysAgo(30).toISOString()).limit(10000),
    supabase.from("ai_usage").select("id,kind,model,error,created_at").eq("success", false).order("created_at", { ascending: false }).limit(10),
    supabase.from("platform_settings").select("value").eq("key", "ai").maybeSingle(),
    supabase.from("audit_log").select("id,action,target,created_at,actor_id").order("created_at", { ascending: false }).limit(15),
    supabase.from("feedback").select("id,kind,message,page,created_at,user_id").order("created_at", { ascending: false }).limit(50),
    supabase.from("sales_enquiries").select("id,name,email,company,websites,message,created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const o = (overview ?? {}) as Record<string, number>;
  const tokens = (ai ?? []).reduce((s, r) => s + r.input_tokens + r.output_tokens, 0);
  const sitesByWs = new Map<string, number>();
  const { data: siteRows } = await supabase.from("sites").select("workspace_id");
  (siteRows ?? []).forEach((s) => sitesByWs.set(s.workspace_id, (sitesByWs.get(s.workspace_id) ?? 0) + 1));
  const ownerEmail = new Map((users ?? []).map((u) => [u.id as string, email(u.email)]));
  const aiSettings = (settings?.value ?? {}) as { model?: string; effort?: string };

  return (
    <div className="animate-fade-up">
      <PageHeader title="Platform admin" description="Users, workspaces, plans and AI usage across Work Office App." actions={admin ? <Link href="/admin/setup" className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-soft">Launch setup</Link> : undefined} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Users" value={o.users ?? 0} hint={`${o.new_users_30d ?? 0} new in 30 days`} />
        <Stat label="Active subscribers" value={o.active_subscriptions ?? 0} hint={`${o.free_workspaces ?? 0} free workspaces`} />
        <Stat label="Monthly recurring revenue" value={usd(o.mrr_pennies ?? 0)} hint="From verified Stripe subscriptions" />
        <Stat label="Published websites" value={o.published_sites ?? 0} hint={`${o.sites ?? 0} websites in total`} />
        <Stat label="AI requests (30d)" value={o.ai_requests_30d ?? 0} hint={`${tokens.toLocaleString("en-GB")} tokens`} />
        <Stat label="AI cost (30d)" value={`$${Number(o.ai_cost_usd_30d ?? 0).toFixed(2)}`} hint={aiLive() ? "Live Claude usage" : "Demo mode, no AI cost"} />
        <Stat label="Page views (30d)" value={(o.page_views_30d ?? 0).toLocaleString("en-GB")} />
        <Stat label="Enquiries (30d)" value={o.leads_30d ?? 0} />
      </div>
      {!admin && <Alert tone="warn" className="mt-4">This panel is open to everyone for now. Names, emails and messages are hidden unless you&apos;re signed in with an admin account.</Alert>}
      <Alert tone="accent" className="mt-4">Infrastructure costs and subscription churn aren&apos;t shown yet: they need the Vercel and Stripe billing APIs to be connected. Support requests are also not built yet.</Alert>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Plans & limits" description="Changes apply immediately to every workspace on that plan." />
          <div className="divide-y divide-line">{((plans ?? []) as Plan[]).map((p) => <PlanEditor key={p.id} plan={p} />)}</div>
        </Card>
        <div className="space-y-6">
          <Card className="p-5">
            <p className="text-[15px] font-semibold">AI model settings</p>
            <p className="mt-1 text-[13px] text-ink-3">Status: {aiLive() ? <Badge tone="good" dot>Claude connected</Badge> : <Badge tone="warn" dot>Demo mode (no API key)</Badge>}</p>
            <AiSettingsForm model={aiSettings.model ?? "claude-opus-5-5"} effort={aiSettings.effort ?? "low"} />
          </Card>
          <Card>
            <CardHeader title="Recent AI errors" />
            {(errors ?? []).length === 0 ? <p className="px-5 py-6 text-sm text-ink-3">No errors recorded.</p> : (
              <ul className="divide-y divide-line text-[13px]">{(errors ?? []).map((e) => <li key={e.id} className="px-5 py-2.5"><p className="font-medium">{e.kind} · {e.model}</p><p className="truncate text-ink-3">{e.error}</p><p className="text-[11px] text-ink-3">{timeAgo(e.created_at)}</p></li>)}</ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Audit log" />
            <ul className="divide-y divide-line text-[13px]">{(audit ?? []).map((a) => <li key={a.id} className="flex justify-between gap-3 px-5 py-2"><span className="truncate">{a.action} <span className="text-ink-3">{ownerEmail.get(a.actor_id ?? "") ?? ""}</span></span><span className="shrink-0 text-ink-3">{timeAgo(a.created_at)}</span></li>)}</ul>
          </Card>
        </div>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Enterprise enquiries" description="Sent from the Enterprise page. Newest first." />
        {(enquiries ?? []).length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-3">No enquiries yet.</p> : (
          <ul className="divide-y divide-line text-[13.5px]">
            {(enquiries ?? []).map((q) => (
              <li key={q.id} className="px-5 py-3">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                  <span className="font-semibold text-ink">{name(q.name)}</span>
                  {admin ? <a href={`mailto:${q.email}`} className="text-accent hover:underline">{q.email}</a> : <span>{email(q.email)}</span>}
                  {q.company && <span>{q.company}</span>}
                  {q.websites && <Badge>{q.websites}</Badge>}
                  <span className="ms-auto">{timeAgo(q.created_at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-ink-2">{admin ? q.message : "Message hidden. Sign in as an admin to read it."}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Feedback" description="What people send from Work Office Points. Newest first." />
        {(feedback ?? []).length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-3">No feedback yet.</p> : (
          <ul className="divide-y divide-line text-[13.5px]">
            {(feedback ?? []).map((f) => (
              <li key={f.id} className="px-5 py-3">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                  <Badge>{({ idea: "Idea", problem: "Problem", love: "Love", other: "Other" } as Record<string, string>)[f.kind] ?? f.kind}</Badge>
                  <span>{ownerEmail.get(f.user_id) || "Guest"}</span>
                  {f.page && <span className="font-mono">{f.page}</span>}
                  <span className="ms-auto">{timeAgo(f.created_at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-ink-2">{f.message}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Workspaces" description="Set a workspace's plan manually (for testing before Stripe is connected)." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-start text-sm">
            <thead className="border-b border-line bg-soft text-xs text-ink-3"><tr><th className="px-5 py-2 font-medium">Workspace</th><th className="px-5 py-2 font-medium">Owner</th><th className="px-5 py-2 font-medium">Websites</th><th className="px-5 py-2 font-medium">Created</th><th className="px-5 py-2 font-medium">Plan</th></tr></thead>
            <tbody className="divide-y divide-line">
              {(workspaces ?? []).map((w) => (
                <tr key={w.id}><td className="px-5 py-2.5 font-medium">{w.name}</td><td className="px-5 py-2.5 text-ink-2">{ownerEmail.get(w.owner_id)}</td><td className="px-5 py-2.5">{sitesByWs.get(w.id) ?? 0}</td><td className="px-5 py-2.5 text-ink-3">{formatDate(w.created_at)}</td>
                  <td className="px-5 py-2.5"><WorkspacePlanSelect workspaceId={w.id} planId={w.plan_id} plans={(plans ?? []).map((p) => ({ id: p.id, name: p.name }))} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Users" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-start text-sm">
            <thead className="border-b border-line bg-soft text-xs text-ink-3"><tr><th className="px-5 py-2 font-medium">Name</th><th className="px-5 py-2 font-medium">Email</th><th className="px-5 py-2 font-medium">Joined</th><th className="px-5 py-2 font-medium">Admin</th></tr></thead>
            <tbody className="divide-y divide-line">
              {(users ?? []).map((u) => (
                <tr key={u.id}><td className="px-5 py-2.5 font-medium">{name(u.full_name)}</td><td className="px-5 py-2.5 text-ink-2">{email(u.email)}</td><td className="px-5 py-2.5 text-ink-3">{formatDate(u.created_at)}</td>
                  <td className="px-5 py-2.5"><AdminToggle userId={u.id} isAdmin={u.is_admin} self={u.id === ctx.userId} locked={!admin} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
