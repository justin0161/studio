import type { Metadata } from "next";
import { ArrowRight, Check, CreditCard, Crown, UserPlus } from "lucide-react";
import { Alert, Badge, Card, Meter, PageHeader } from "@/components/ui";
import { getContext, type Plan } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/ai/service";
import { aiLive } from "@/lib/config";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ENTERPRISE_HREF, freeMonths, planFeatures, planPrice } from "@/lib/pricing";
import { BillingPeriodSwitch, PlanPrice } from "@/components/pricing/BillingPeriod";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";
import { fmtPoints, type Rewards } from "@/lib/points";
import { FREE_UPGRADES, POINTS_ON } from "@/lib/features";
import { FreePlanButton } from "@/components/pricing/FreePlanButton";
import { AI_TEAM_PLAN } from "@/lib/employees/roster";

export const metadata: Metadata = { title: "Upgrade & plan" };

export default async function BillingPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString();
  const [{ data: plans }, { data: sub }, { count: siteCount }, usage, { count: visitCount }, { data: rewardsData }] = await Promise.all([
    supabase.from("plans").select("*").eq("active", true).order("sort"),
    supabase.from("subscriptions").select("*").eq("workspace_id", ctx.workspace.id).maybeSingle(),
    supabase.from("sites").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).neq("status", "archived"),
    getUsage(supabase, ctx),
    supabase.from("page_views").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id).eq("event", "pageview").gte("created_at", monthStart),
    ctx.isGuest ? Promise.resolve({ data: null }) : supabase.rpc("get_rewards").then((r) => (r.error ? { data: null } : r)),
  ]);
  const rewards = rewardsData as Rewards | null;
  const rules = rewards?.rules;
  const onFree = ctx.plan.id === "free";
  const upgradePlan = ((plans ?? []) as Plan[]).find((p) => p.id === rules?.plan_upgrade_plan)?.name ?? "Business";
  const balance = rewards?.balance ?? 0;
  const enough = !!rules && balance >= rules.plan_upgrade_cost;
  const visits = visitCount ?? 0;
  const visitLimit = ctx.plan.monthly_visits ?? 0;
  const overVisits = visitLimit > 0 && visits >= visitLimit;
  const nearVisits = visitLimit > 0 && !overVisits && visits >= visitLimit * 0.8;
  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY);
  const canSwitch = ctx.role === "owner" || ctx.role === "admin";
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Upgrade & plan" description="Your plan, what you've used, and how to get more." />

      {FREE_UPGRADES && ctx.plan.id !== "business" && canSwitch && (
        <section className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#1d1550] to-[#5a48e0] p-6 text-white shadow-card sm:p-7">
          <p className="inline-flex rounded-full bg-white/15 px-2.5 py-0.5 text-[12px] font-semibold">Free while we&apos;re testing</p>
          <h2 className="mt-2 text-[1.4rem] font-semibold tracking-[-0.02em]">{`Try ${AI_TEAM_PLAN} for free`}</h2>
          <p className="mt-1 max-w-2xl text-[14.5px] text-white/80">{`Switch to ${AI_TEAM_PLAN} and put your whole AI team to work. No card and no payment: nothing will ever be charged for this. You can switch back to Free any time.`}</p>
          <div className="mt-4"><FreePlanButton plan="business" label={`Switch to ${AI_TEAM_PLAN} for free`} className="h-11 rounded-full bg-white px-5 text-[14.5px] font-semibold text-[#1d1550] hover:bg-white/90" /></div>
        </section>
      )}
      {FREE_UPGRADES && ctx.plan.id === "business" && !sub && (
        <Alert className="mb-6">{`You're on ${AI_TEAM_PLAN} for free while we're testing. No card is needed and nothing will be charged.`}</Alert>
      )}

      {onFree && !FREE_UPGRADES && (
        <section className="mb-6 rounded-2xl bg-panel p-6 shadow-card sm:p-7">
          <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em]">How to upgrade</h2>
          <p className="mt-1 text-[14px] text-ink-3">{`${upgradePlan} gives you more websites, every app and no Work Office App branding on your published sites.`}</p>
          <ol className={cn("mt-5 grid gap-3", POINTS_ON && "md:grid-cols-2")}>
            {POINTS_ON && (
            <li className="flex flex-col rounded-xl border border-line p-5">
              <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold"><Crown className="size-4" />Use Work Office Points<span className="rounded-full bg-good-soft px-2 py-0.5 text-[11.5px] font-semibold text-good">Available now</span></p>
              {ctx.isGuest ? (
                <>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-3">Create a free account first. Then you earn points by making and publishing websites and inviting friends, and spend them on an upgrade. No card needed.</p>
                  <Link href="/signup" className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink hover:bg-ink-hover"><UserPlus className="size-4" />Create a free account</Link>
                </>
              ) : rules ? (
                <>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-3">{`Spend ${fmtPoints(rules.plan_upgrade_cost)} points to move to ${upgradePlan} for ${rules.plan_upgrade_days} days. No card needed. You earn points by making and publishing websites and inviting friends.`}</p>
                  <div className="mt-4">
                    <div className="flex justify-between text-[12.5px] text-ink-3"><span>{`You have ${fmtPoints(balance)} points`}</span><span>{`${fmtPoints(rules.plan_upgrade_cost)} needed`}</span></div>
                    <div className="mt-1.5"><Meter value={Math.min(balance, rules.plan_upgrade_cost)} max={rules.plan_upgrade_cost} /></div>
                  </div>
                  <Link href="/app/rewards" className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink hover:bg-ink-hover">{enough ? `Upgrade to ${upgradePlan}` : "Earn more points"}<ArrowRight className="size-4" /></Link>
                </>
              ) : (
                <>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-3">Earn points by making and publishing websites and inviting friends, then spend them on an upgrade. No card needed.</p>
                  <Link href="/app/rewards" className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink hover:bg-ink-hover">See my points<ArrowRight className="size-4" /></Link>
                </>
              )}
            </li>
            )}
            <li className="flex flex-col rounded-xl border border-line p-5">
              <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold"><CreditCard className="size-4" />Pay monthly by card<span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-ink-3">Coming soon</span></p>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-3">Monthly plans, including your own domain, are on the way. You can see them below. Nobody can be charged until they launch.</p>
              <a href="#plans" className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-line-2 px-4 text-[13.5px] font-semibold hover:bg-soft">Compare plans</a>
            </li>
          </ol>
        </section>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="p-6">
          <p className="text-[13px] text-ink-3">Current plan</p>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-2xl font-semibold">{ctx.plan.name}</p>
            <Badge tone={sub?.status === "past_due" ? "bad" : "good"} dot>{sub ? sub.status.replace("_", " ") : "Active"}</Badge>
          </div>
          <p className="mt-1 text-ink-2">{FREE_UPGRADES && !sub && ctx.plan.id === "business" ? "Free while we're testing" : ctx.workspace.points_plan_until ? "Paid for with Work Office Points" : ctx.plan.custom_pricing ? "Custom pricing" : ctx.plan.price_pennies ? `${planPrice(ctx.plan)} per month` : "Free forever"}</p>
          {ctx.workspace.points_plan_until && <p className="mt-1 text-sm text-ink-3">Until {new Date(ctx.workspace.points_plan_until).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}, then back to Free.{POINTS_ON && <>{" "}<Link href="/app/rewards" className="font-medium text-accent hover:underline">Add more time</Link></>}</p>}
          {sub?.current_period_end && <p className="mt-1 text-sm text-ink-3">{sub.cancel_at_period_end ? "Cancels" : "Renews"} on {new Date(sub.current_period_end).toLocaleDateString("en-GB")}</p>}
          {sub?.status === "past_due" && <Alert tone="bad" className="mt-4">Your last payment failed. Please update your payment method to avoid interruption.</Alert>}
        </Card>
        <Card className="p-6">
          <p className="text-[15px] font-semibold">Usage</p>
          <div className="mt-4 space-y-4 text-sm">
            <div><div className="mb-1.5 flex justify-between"><span className="text-ink-2">Websites right now</span><span className="tabular-nums">{WEBSITE_LIMIT_ENABLED ? `${siteCount ?? 0} / ${ctx.plan.max_websites}` : `${siteCount ?? 0} · no limit for now`}</span></div>{WEBSITE_LIMIT_ENABLED && <Meter value={siteCount ?? 0} max={ctx.plan.max_websites} />}</div>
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

      <div className="group/bill">
      <div className="mb-4 mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="plans" className="mb-1 scroll-mt-24 text-lg font-semibold">Plans</h2>
          <p className="text-[13.5px] text-ink-3">{FREE_UPGRADES ? `${AI_TEAM_PLAN} is free while we're testing. Paying by card is coming soon.` : stripeReady ? "Pick the plan that fits." : POINTS_ON ? "Paying by card is coming soon. Until then, Work Office Points is the way to upgrade." : "Paying by card is coming soon."}</p>
        </div>
        <BillingPeriodSwitch id="billing" bestSaving={Math.max(0, ...((plans ?? []) as Plan[]).map(freeMonths))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {((plans ?? []) as Plan[]).map((p) => {
          const current = p.id === ctx.plan.id;
          return (
            <Card key={p.id} className={cn("flex flex-col p-5", current && "ring-[1.5px] ring-accent")}>
              <div className="flex items-center justify-between"><p className="font-semibold">{p.name}</p>{current && <Badge tone="accent">Current</Badge>}</div>
              <PlanPrice plan={p} className="mt-3 text-2xl font-semibold" unitClass="text-ink-3" noteClass="text-ink-3" />
              <ul className="mt-4 flex-1 space-y-2 text-[13px] text-ink-2">
                {planFeatures(p).map((f) => (
                  <li key={f.text} className="flex gap-2"><Check className="size-4 shrink-0 text-accent" /><span>{f.text}{f.soon && <span className="ms-1.5 rounded-full bg-soft px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-ink-3">Soon</span>}</span></li>
                ))}
              </ul>
              {FREE_UPGRADES && canSwitch && !current && !sub && (p.id === "business" || (p.id === "free" && ctx.plan.id === "business")) ? (
                <div className="mt-5"><FreePlanButton plan={p.id as "business" | "free"} label={p.id === "business" ? "Switch for free" : "Back to Free"}
                  className={cn("h-9 w-full rounded-[10px] text-[13px] font-semibold", p.id === "business" ? "bg-ink text-on-ink hover:bg-ink-hover" : "border border-line-2 hover:bg-soft")} icon={p.id === "business"} /></div>
              ) : POINTS_ON && !current && !stripeReady && p.id === rules?.plan_upgrade_plan && !ctx.isGuest ? (
                <Link href="/app/rewards" className="mt-5 inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-ink text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover"><Crown className="size-3.5" />Upgrade with points</Link>
              ) : p.custom_pricing && !current ? (
                <Link href={ENTERPRISE_HREF} className="mt-5 inline-flex h-9 items-center justify-center rounded-[10px] bg-ink text-[13px] font-medium text-on-ink transition hover:bg-ink-hover">Contact us</Link>
              ) : (
                <button disabled title={stripeReady ? undefined : "Payments are not connected yet"} className="mt-5 h-9 rounded-[10px] border border-line-2 text-[13px] font-medium text-ink-3">
                  {current ? "Your plan" : stripeReady ? `Switch to ${p.name}` : "Coming soon"}
                </button>
              )}
            </Card>
          );
        })}
      </div>
      </div>
    </div>
  );
}
