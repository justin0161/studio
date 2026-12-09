import type { Metadata } from "next";
import { Check, Crown } from "lucide-react";
import { Alert, Badge, Card, Meter, PageHeader } from "@/components/ui";
import { getContext, type Plan } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/ai/service";
import { aiLive } from "@/lib/config";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ENTERPRISE_HREF, planFeatures, planPrice, yearlyNote } from "@/lib/pricing";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";

export const metadata: Metadata = { title: "Billing & plans" };

export default async function BillingPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString();
  const [{ data: plans }, { data: sub }, { count: siteCount }, usage, { count: visitCount }] = await Promise.all([
    supabase.from("plans").select("*").eq("active", true).order("sort"),
    supabase.from("subscriptions").select("*").eq("workspace_id", ctx.workspace.id).maybeSingle(),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
    getUsage(supabase, ctx),
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", monthStart),
  ]);
  const visits = visitCount ?? 0;
  const visitLimit = ctx.plan.monthly_visits ?? 0;
  const overVisits = visitLimit > 0 && visits >= visitLimit;
  const nearVisits = visitLimit > 0 && !overVisits && visits >= visitLimit * 0.8;
  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY);
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Plan & billing" description="Your subscription, usage and plan options." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="p-6">
          <p className="text-[13px] text-ink-3">Current plan</p>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-2xl font-semibold">{ctx.plan.name}</p>
            <Badge tone={sub?.status === "past_due" ? "bad" : "good"} dot>{sub ? sub.status.replace("_", " ") : "Active"}</Badge>
          </div>
          <p className="mt-1 text-ink-2">{ctx.workspace.points_plan_until ? "Paid for with Caspa Points" : ctx.plan.custom_pricing ? "Custom pricing" : ctx.plan.price_pennies ? `${planPrice(ctx.plan)} per month` : "Free forever"}</p>
          {ctx.workspace.points_plan_until && <p className="mt-1 text-sm text-ink-3">Until {new Date(ctx.workspace.points_plan_until).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}, then back to Free. <Link href="/app/rewards" className="font-medium text-accent hover:underline">Add more time</Link></p>}
          {ctx.plan.id === "free" && (
            <Link href="/app/rewards" className="mt-4 flex items-center gap-3 rounded-xl bg-[#f2f1fa] p-3 text-[13px] text-[#372e89] transition hover:bg-[#e9e7f7] dark:bg-[#211c53] dark:text-[#dbd8f2]">
              <Crown className="size-4 shrink-0" /><span className="flex-1">Upgrade to Business with Caspa Points. No card needed.</span><span className="font-semibold">See points →</span>
            </Link>
          )}
          {sub?.current_period_end && <p className="mt-1 text-sm text-ink-3">{sub.cancel_at_period_end ? "Cancels" : "Renews"} on {new Date(sub.current_period_end).toLocaleDateString("en-GB")}</p>}
          {sub?.status === "past_due" && <Alert tone="bad" className="mt-4">Your last payment failed. Please update your payment method to avoid interruption.</Alert>}
        </Card>
        <Card className="p-6">
          <p className="text-[15px] font-semibold">Usage this month</p>
          <div className="mt-4 space-y-4 text-sm">
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">Websites</span><span className="tabular-nums">{WEBSITE_LIMIT_ENABLED ? `${siteCount ?? 0} / ${ctx.plan.max_websites}` : `${siteCount ?? 0} · no limit for now`}</span></div>{WEBSITE_LIMIT_ENABLED && <Meter value={siteCount ?? 0} max={ctx.plan.max_websites} />}</div>
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">AI generations &amp; edits</span><span className="tabular-nums">{usage.liveUsed} / {usage.limit}</span></div><Meter value={usage.liveUsed} max={usage.limit} />
              {!aiLive() && <p className="mt-1.5 text-xs text-ink-3">Demo mode: {usage.demoUsed} demo request{usage.demoUsed === 1 ? "" : "s"} this month (free, not counted).</p>}</div>
            {visitLimit > 0 && (
              <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">Website visits</span><span className="tabular-nums">{visits.toLocaleString("en-US")} / {visitLimit.toLocaleString("en-US")}</span></div><Meter value={Math.min(visits, visitLimit)} max={visitLimit} />
                {overVisits ? <p className="mt-1.5 text-xs text-ink-3">You&apos;ve passed this plan&apos;s visits for the month. Your websites stay online. A bigger plan suits sites this busy.</p>
                  : nearVisits ? <p className="mt-1.5 text-xs text-ink-3">You&apos;re close to this plan&apos;s visits for the month. Your websites stay online either way.</p> : null}</div>
            )}
          </div>
        </Card>
      </div>

      {!stripeReady && (
        <Alert tone="warn" className="mt-6">
          <strong>Payments aren&apos;t connected yet.</strong> Plan upgrades will work through Stripe Checkout once the platform owner adds the Stripe keys. No one can be charged until then. Administrators can change a workspace&apos;s plan from the admin area for testing.
        </Alert>
      )}

      <h2 className="mb-4 mt-10 text-lg font-semibold">Plans</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {((plans ?? []) as Plan[]).map((p) => {
          const current = p.id === ctx.plan.id;
          return (
            <Card key={p.id} className={cn("flex flex-col p-5", current && "ring-[1.5px] ring-accent")}>
              <div className="flex items-center justify-between"><p className="font-semibold">{p.name}</p>{current && <Badge tone="accent">Current</Badge>}</div>
              <p className="mt-3 text-2xl font-semibold">{planPrice(p)}{!p.custom_pricing && <span className="text-sm font-normal text-ink-3">/mo</span>}</p>
              {yearlyNote(p) && <p className="mt-1 text-[12px] text-ink-3">{yearlyNote(p)}</p>}
              <ul className="mt-4 flex-1 space-y-2 text-[13px] text-ink-2">
                {planFeatures(p).map((f) => (
                  <li key={f.text} className="flex gap-2"><Check className="size-4 shrink-0 text-accent" /><span>{f.text}{f.soon && <span className="ms-1.5 rounded-full bg-soft px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-ink-3">Soon</span>}</span></li>
                ))}
              </ul>
              {p.custom_pricing && !current ? (
                <Link href={ENTERPRISE_HREF} className="mt-5 inline-flex h-9 items-center justify-center rounded-[10px] bg-ink text-[13px] font-medium text-on-ink transition hover:bg-ink-hover">Contact us</Link>
              ) : (
                <button disabled title={stripeReady ? undefined : "Payments are not connected yet"} className="mt-5 h-9 rounded-[10px] border border-line-2 text-[13px] font-medium text-ink-3">
                  {current ? "Your plan" : stripeReady ? `Switch to ${p.name}` : "Available soon"}
                </button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
