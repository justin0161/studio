import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Alert, Badge, Card, Meter, PageHeader } from "@/components/ui";
import { getContext, type Plan } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/ai/service";
import { aiLive } from "@/lib/config";
import { cn, gbp } from "@/lib/utils";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";

export const metadata: Metadata = { title: "Billing & plans" };

export default async function BillingPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const [{ data: plans }, { data: sub }, { count: siteCount }, { count: memberCount }, usage] = await Promise.all([
    supabase.from("plans").select("*").eq("active", true).order("sort"),
    supabase.from("subscriptions").select("*").eq("workspace_id", ctx.workspace.id).maybeSingle(),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
    supabase.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
    getUsage(supabase, ctx),
  ]);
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
          <p className="mt-1 text-ink-2">{ctx.plan.price_pennies ? `${gbp(ctx.plan.price_pennies)} per month` : "Free forever"}</p>
          {sub?.current_period_end && <p className="mt-1 text-sm text-ink-3">{sub.cancel_at_period_end ? "Cancels" : "Renews"} on {new Date(sub.current_period_end).toLocaleDateString("en-GB")}</p>}
          {sub?.status === "past_due" && <Alert tone="bad" className="mt-4">Your last payment failed. Please update your payment method to avoid interruption.</Alert>}
        </Card>
        <Card className="p-6">
          <p className="text-[15px] font-semibold">Usage this month</p>
          <div className="mt-4 space-y-4 text-sm">
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">Websites</span><span className="tabular-nums">{WEBSITE_LIMIT_ENABLED ? `${siteCount ?? 0} / ${ctx.plan.max_websites}` : `${siteCount ?? 0} · no limit for now`}</span></div>{WEBSITE_LIMIT_ENABLED && <Meter value={siteCount ?? 0} max={ctx.plan.max_websites} />}</div>
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">AI generations &amp; edits</span><span className="tabular-nums">{usage.liveUsed} / {usage.limit}</span></div><Meter value={usage.liveUsed} max={usage.limit} />
              {!aiLive() && <p className="mt-1.5 text-xs text-ink-3">Demo mode: {usage.demoUsed} demo request{usage.demoUsed === 1 ? "" : "s"} this month (free, not counted).</p>}</div>
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">Team members</span><span className="tabular-nums">{memberCount ?? 1} / {ctx.plan.team_members}</span></div><Meter value={memberCount ?? 1} max={ctx.plan.team_members} /></div>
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
              <p className="mt-3 text-2xl font-semibold">{p.price_pennies ? gbp(p.price_pennies) : "£0"}<span className="text-sm font-normal text-ink-3">/mo</span></p>
              <ul className="mt-4 flex-1 space-y-2 text-[13px] text-ink-2">
                <li className="flex gap-2"><Check className="size-4 shrink-0 text-accent" />{p.max_websites} website{p.max_websites === 1 ? "" : "s"}</li>
                <li className="flex gap-2"><Check className="size-4 shrink-0 text-accent" />{p.ai_generations_per_month.toLocaleString("en-GB")} AI generations / month</li>
                <li className="flex gap-2"><Check className="size-4 shrink-0 text-accent" />{p.team_members} team member{p.team_members === 1 ? "" : "s"}</li>
                <li className="flex gap-2"><Check className={cn("size-4 shrink-0", p.custom_domains ? "text-accent" : "text-line-2")} /><span className={p.custom_domains ? "" : "text-ink-3 line-through"}>Custom domains</span></li>
                <li className="flex gap-2"><Check className={cn("size-4 shrink-0", p.remove_branding ? "text-accent" : "text-line-2")} /><span className={p.remove_branding ? "" : "text-ink-3 line-through"}>Remove Caspa Studio branding</span></li>
              </ul>
              <button disabled title={stripeReady ? undefined : "Payments are not connected yet"} className="mt-5 h-9 rounded-[10px] border border-line-2 text-[13px] font-medium text-ink-3">
                {current ? "Your plan" : stripeReady ? `Switch to ${p.name}` : "Available soon"}
              </button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
