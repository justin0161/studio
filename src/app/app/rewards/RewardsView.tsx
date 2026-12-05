"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Crown, Gift, Globe, Heart, Lightbulb, Loader2, Mail, MessageSquare, Rocket, Share2, Sparkles, Users, Wrench, type LucideIcon } from "lucide-react";
import { Alert, Button, Card, PageHeader, Textarea } from "@/components/ui";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import { redeemReward, submitFeedback, type RewardKind } from "@/app/actions/points";
import { FEEDBACK_KINDS, fmtPoints, type FeedbackKind, type Rewards } from "@/lib/points";
import { cn } from "@/lib/utils";
import { WEBSITE_LIMIT_ENABLED } from "@/lib/limits";

type Props = { data: Rewards; now: number; inviteUrl: string; aiLive: boolean; isGuest: boolean; workspaceName: string; sitesUsed: number; maxWebsites: number };

/** Counts up to the balance, so earning points feels like something. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    from.current = target;
    if (start === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { requestAnimationFrame(() => setShown(target)); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setShown(Math.round(start + (target - start) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

export function RewardsView(props: Props) {
  const { data } = props;
  const r = data.rules;
  const router = useRouter();
  const [balance, setBalance] = useState(data.balance);
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null);
  const shown = useCountUp(balance);
  const onPointsPlan = Boolean(data.points_plan_until);
  const paidPlan = data.plan_id !== "free" && !onPointsPlan;
  // The goal bar points at Professional unless the workspace already pays for a plan.
  const goals = [...(props.aiLive ? [r.ai_boost_cost] : []), ...(paidPlan ? [] : [r.plan_upgrade_cost])];
  const nextGoal = goals.find((c) => c > balance) ?? goals[goals.length - 1] ?? r.ai_boost_cost;
  const goalName = nextGoal === r.plan_upgrade_cost && !paidPlan ? `${r.plan_upgrade_days} days of Professional` : "an AI boost";
  const until = data.points_plan_until ? new Date(data.points_plan_until).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  const feedbackRef = useRef<HTMLDivElement>(null);
  const inviteRef = useRef<HTMLDivElement>(null);

  // The server's balance wins whenever the page refreshes.
  useEffect(() => { requestAnimationFrame(() => setBalance(data.balance)); }, [data.balance]);

  const earned = (n: number) => { setBalance((b) => b + n); setGain({ n, key: Date.now() }); router.refresh(); };

  const feedbackReady = !data.next_feedback_reward || Date.parse(data.next_feedback_reward) <= props.now;
  const ways: { icon: LucideIcon; title: string; points: string; text: string; done?: boolean; progress?: [number, number]; action: React.ReactNode }[] = [
    {
      icon: Sparkles, title: "Create your first website", points: `+${r.first_site}`, done: data.first_site,
      text: data.first_site ? "Done. Nice work!" : "Describe your business and Caspa builds it in about a minute.",
      action: !data.first_site && <Link href="/app/create" className={linkBtn}>Make a website<ArrowRight className="size-3.5" /></Link>,
    },
    {
      icon: Rocket, title: "Publish a website", points: `+${r.publish} each`, done: data.published >= r.publish_max, progress: [data.published, r.publish_max],
      text: `Put a website online. Counts for up to ${r.publish_max} websites.`,
      action: data.published < r.publish_max && <Link href="/app/hosting" className={linkBtn}>Go to hosting<ArrowRight className="size-3.5" /></Link>,
    },
    {
      icon: Gift, title: "Invite a friend", points: `+${r.referral} each`, done: data.friends_rewarded >= r.referral_max, progress: [data.friends_rewarded, r.referral_max],
      text: `When a friend signs up with your link and publishes their first website, you get ${r.referral} and they get ${r.referred}.${data.friends_joined > data.friends_rewarded ? ` ${data.friends_joined - data.friends_rewarded} signed up and haven't published yet.` : ""}`,
      action: <button onClick={() => inviteRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} className={linkBtn}>Get your link<ArrowRight className="size-3.5" /></button>,
    },
    {
      icon: Users, title: "Bring in a teammate", points: `+${r.team_join} each`, done: data.team_joins >= r.team_join_max, progress: [data.team_joins, r.team_join_max],
      text: "When someone you invite to your workspace accepts.",
      action: <Link href="/app/team" className={linkBtn}>Invite someone<ArrowRight className="size-3.5" /></Link>,
    },
    {
      icon: MessageSquare, title: "Tell us what you think", points: `+${r.feedback} a week`,
      text: feedbackReady ? "Ideas, problems, things you love. We read everything." : `Thanks for your last one! Your next feedback reward unlocks on ${new Date(data.next_feedback_reward!).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`,
      action: <button onClick={() => { feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); feedbackRef.current?.querySelector("textarea")?.focus({ preventScroll: true }); }} className={linkBtn}>Write feedback<ArrowRight className="size-3.5" /></button>,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Caspa Points" description="Earn points for building and sharing. Spend them on Professional, extra websites and AI." />

      {props.isGuest && <Alert tone="accent" className="mb-6">Your points are saved to this guest session. <Link href="/signup" className="font-semibold underline">Save your work</Link> to keep them for good.</Alert>}

      {/* Balance */}
      <section className="relative mb-8 overflow-hidden rounded-[24px] bg-[#16092e] p-6 text-white shadow-lift sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_10%_0%,rgba(114,2,253,.55),transparent_60%),radial-gradient(45%_80%_at_100%_100%,rgba(236,72,153,.3),transparent_60%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-5">
            <div className="relative size-20 shrink-0 sm:size-24">
              <div aria-hidden className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#c4b5fd,#f0abfc,#7202fd,#c4b5fd)] p-[3px] motion-safe:animate-[spin_8s_linear_infinite]"><div className="size-full rounded-full bg-[#16092e]" /></div>
              <GhostCharacter mood="happy" look={{ x: 0, y: 0 }} className="absolute inset-2.5 size-[calc(100%-1.25rem)] motion-safe:animate-[helper-float_3.6s_ease-in-out_infinite]" />
            </div>
            <div className="relative">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#c4b5fd]">Your balance</p>
              <p className="mt-1 flex items-baseline gap-2.5">
                <span className="text-[3rem] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[3.6rem]" aria-live="polite">{fmtPoints(shown)}</span>
                <span className="text-[15px] font-medium text-white/70">points</span>
              </p>
              <p className="mt-2 text-[13px] text-white/60">{fmtPoints(data.earned)} earned all time</p>
              {gain && <span key={gain.key} aria-hidden className="absolute -top-2 start-32 rounded-full bg-[#f0abfc] px-2.5 py-0.5 text-[13px] font-bold text-[#3b0764] motion-safe:animate-[points-pop_1.6s_ease-out_both]">+{gain.n}</span>}
            </div>
          </div>
          <div className="w-full max-w-sm rounded-2xl bg-white/[.07] p-4 ring-1 ring-inset ring-white/10 md:w-72">
            <p className="text-[12.5px] text-white/70">{balance >= nextGoal ? "You can unlock a reward" : `${fmtPoints(nextGoal - balance)} more for ${goalName}`}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#c4b5fd] to-[#f0abfc] transition-[width] duration-700" style={{ width: `${Math.min(100, (balance / nextGoal) * 100)}%` }} /></div>
            <p className="mt-2 text-[11.5px] tabular-nums text-white/50">{fmtPoints(Math.min(balance, nextGoal))} / {fmtPoints(nextGoal)}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section>
            <h2 className="mb-3 text-[17px] font-semibold tracking-[-0.01em]">Ways to earn</h2>
            <Card className="divide-y divide-line">
              {ways.map((w) => (
                <div key={w.title} className="flex gap-4 p-4 sm:p-5">
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", w.done ? "bg-good-soft text-good" : "bg-accent-soft text-accent")}>{w.done ? <Check className="size-5" /> : <w.icon className="size-5" />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-[14.5px] font-semibold">{w.title}</p>
                      <span className="rounded-full bg-[#f5f0ff] px-2 py-0.5 text-[11.5px] font-bold text-[#7202fd] dark:bg-[#2a1850] dark:text-[#d6b8ff]">{w.points}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{w.text}</p>
                    {w.progress && (
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-[#7202fd]" style={{ width: `${(w.progress[0] / w.progress[1]) * 100}%` }} /></div>
                        <span className="text-[11.5px] tabular-nums text-ink-3">{w.progress[0]} of {w.progress[1]}</span>
                      </div>
                    )}
                  </div>
                  <div className="hidden shrink-0 self-center sm:block">{w.action}</div>
                </div>
              ))}
            </Card>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <div ref={inviteRef}><InviteCard url={props.inviteUrl} rules={r} /></div>
            <div ref={feedbackRef}><FeedbackCard rewardReady={feedbackReady} points={r.feedback} onEarned={earned} /></div>
          </div>
        </div>

        <aside className="space-y-6">
          <section>
            <h2 className="mb-3 text-[17px] font-semibold tracking-[-0.01em]">Spend your points</h2>
            <div className="space-y-3">
              <RewardCard reward="plan_upgrade" icon={Crown} featured title={onPointsPlan ? `Add ${r.plan_upgrade_days} more days of Professional` : `Professional for ${r.plan_upgrade_days} days`}
                confirmText={onPointsPlan ? `Spend ${fmtPoints(r.plan_upgrade_cost)} points to add ${r.plan_upgrade_days} more days of Professional?` : `Spend ${fmtPoints(r.plan_upgrade_cost)} points to move ${props.workspaceName} to Professional for ${r.plan_upgrade_days} days?`}
                cost={r.plan_upgrade_cost} balance={balance} canRedeem={data.can_redeem}
                text={`Upgrades ${props.workspaceName}: up to 5 websites and no Caspa branding on your published sites. It goes back to Free when the time runs out, and nothing you've made is lost.`}
                status={onPointsPlan ? `Professional until ${until}` : undefined}
                limit={paidPlan ? "This workspace is already on a paid plan, so it has everything Professional includes." : undefined}
                maxed={paidPlan} maxedLabel="Already included" doneText={`You're on Professional. Enjoy!`} onDone={(b) => { setBalance(b); router.refresh(); }} />
              <RewardCard reward="website_slot" icon={Globe} title="An extra website" cost={r.website_slot_cost} balance={balance} canRedeem={data.can_redeem}
                text={WEBSITE_LIMIT_ENABLED ? `Adds one more website to ${props.workspaceName}, for good. You're using ${props.sitesUsed} of ${props.maxWebsites}.` : `Adds one more website to ${props.workspaceName}, for good.`}
                limit={!WEBSITE_LIMIT_ENABLED ? "There's no website limit right now, so you can already make as many as you like." : data.website_slots >= r.website_slot_max ? `You've unlocked the most extra websites (${r.website_slot_max}).` : data.website_slots ? `${data.website_slots} of ${r.website_slot_max} unlocked` : undefined}
                maxed={!WEBSITE_LIMIT_ENABLED || data.website_slots >= r.website_slot_max} maxedLabel={WEBSITE_LIMIT_ENABLED ? undefined : "Not needed now"} onDone={(b) => { setBalance(b); router.refresh(); }} />
              <RewardCard reward="ai_boost" icon={Sparkles} title={`${r.ai_boost_amount} extra AI generations`} cost={r.ai_boost_cost} balance={balance} canRedeem={data.can_redeem}
                text="Added to this month's allowance for every website in this workspace."
                limit={!props.aiLive ? "AI is in demo mode right now, where generations are free. This unlocks once AI is switched on." : data.ai_boosts_this_month >= r.ai_boost_max ? "You've used the most boosts this month." : undefined}
                maxed={!props.aiLive || data.ai_boosts_this_month >= r.ai_boost_max} maxedLabel={props.aiLive ? "Limit reached" : "Not available yet"} onDone={(b) => { setBalance(b); router.refresh(); }} />
            </div>
            {!data.can_redeem && <p className="mt-3 text-[12.5px] text-ink-3">Only workspace owners and admins can spend points on this workspace.</p>}
          </section>

          <section>
            <h2 className="mb-3 text-[17px] font-semibold tracking-[-0.01em]">History</h2>
            <Card>
              {data.events.length === 0 ? (
                <p className="p-5 text-[13px] text-ink-3">Nothing yet. Your points will show up here.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.events.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium">{e.note || e.kind}</p>
                        <p className="text-[11.5px] text-ink-3">{new Date(e.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                      </div>
                      <span className={cn("shrink-0 text-[13.5px] font-semibold tabular-nums", e.points > 0 ? "text-[#7202fd] dark:text-[#c9a7ff]" : "text-ink-3")}>{e.points > 0 ? "+" : "−"}{fmtPoints(Math.abs(e.points))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </aside>
      </div>
    </div>
  );
}

const linkBtn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-accent transition hover:bg-accent-soft";

function InviteCard({ url, rules }: { url: string; rules: Rewards["rules"] }) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => { requestAnimationFrame(() => setCanShare(typeof navigator.share === "function")); }, []);
  const text = `I'm building my website with Caspa. Join with my link and we both get bonus points:`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt("Copy your invite link:", url); }
  };
  return (
    <Card className="h-full p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-[#fdf2f8] text-[#db2777] dark:bg-[#3a1428] dark:text-[#f9a8d4]"><Gift className="size-5" /></span>
      <h3 className="mt-3 text-[15.5px] font-semibold">Invite friends</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-3">Share your link. When a friend publishes their first website, you get <strong className="text-ink">{rules.referral}</strong> points and they get <strong className="text-ink">{rules.referred}</strong>.</p>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-soft p-1.5 ps-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink-2" title={url}>{url.replace(/^https?:\/\//, "")}</span>
        <Button size="sm" variant={copied ? "secondary" : "accent"} onClick={copy}>{copied ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy</>}</Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`mailto:?subject=${encodeURIComponent("Build your website with Caspa")}&body=${encodeURIComponent(`${text}\n\n${url}`)}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] font-medium text-ink-2 hover:border-line-2 hover:text-ink"><Mail className="size-3.5" />Email</a>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] font-medium text-ink-2 hover:border-line-2 hover:text-ink"><MessageSquare className="size-3.5" />WhatsApp</a>
        {canShare && <button onClick={() => navigator.share({ title: "Caspa", text, url }).catch(() => {})} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] font-medium text-ink-2 hover:border-line-2 hover:text-ink"><Share2 className="size-3.5" />More</button>}
      </div>
    </Card>
  );
}

const KIND_ICON: Record<FeedbackKind, LucideIcon> = { idea: Lightbulb, problem: Wrench, love: Heart, other: MessageSquare };

function FeedbackCard({ rewardReady, points, onEarned }: { rewardReady: boolean; points: number; onEarned: (n: number) => void }) {
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const send = () => start(async () => {
    setError("");
    const r = await submitFeedback(kind, msg, window.location.pathname);
    if (!r.ok) return setError(r.error);
    setMsg("");
    setDone(r.points ? `Thank you! +${r.points} points.` : "Thank you! We've got it.");
    if (r.points) onEarned(r.points);
  });
  return (
    <Card className="h-full p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-good-soft text-good"><MessageSquare className="size-5" /></span>
      <h3 className="mt-3 text-[15.5px] font-semibold">Share feedback</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-3">{rewardReady ? <>Earn <strong className="text-ink">{points}</strong> points for your next message (20 characters or more).</> : "Your weekly feedback reward is used, but we'd still love to hear from you."}</p>
      {done ? (
        <div className="mt-4 rounded-xl bg-good-soft p-4 text-[13.5px] font-medium text-good">
          {done}
          <button onClick={() => setDone(null)} className="ms-2 font-semibold underline">Send more</button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Kind of feedback">
            {(Object.keys(FEEDBACK_KINDS) as FeedbackKind[]).map((k) => {
              const I = KIND_ICON[k];
              return (
                <button key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition", kind === k ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-ink-2 hover:border-line-2")}>
                  <I className="size-3.5" />{FEEDBACK_KINDS[k]}
                </button>
              );
            })}
          </div>
          <Textarea rows={3} maxLength={4000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="What would make Caspa better for you?" aria-label="Your feedback" />
          {error && <p role="alert" className="text-[12.5px] text-bad">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11.5px] tabular-nums text-ink-3">{msg.trim().length < 20 && rewardReady ? `${Math.max(0, 20 - msg.trim().length)} more characters for points` : ""}</span>
            <Button size="sm" variant="accent" disabled={pending || msg.trim().length < 10} onClick={send}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : null}Send feedback</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function RewardCard(props: {
  reward: RewardKind; icon: LucideIcon; title: string; text: string; cost: number; balance: number;
  canRedeem: boolean; maxed: boolean; maxedLabel?: string; limit?: string; onDone: (balance: number) => void;
  featured?: boolean; confirmText?: string; status?: string; doneText?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const short = props.balance < props.cost;
  const redeem = () => {
    if (!confirm(props.confirmText ?? `Spend ${fmtPoints(props.cost)} points on ${props.title.toLowerCase()}?`)) return;
    start(async () => {
      setError("");
      const r = await redeemReward(props.reward);
      if (!r.ok) return setError(r.error);
      setOk(true);
      props.onDone(r.balance);
    });
  };
  return (
    <Card className={cn("p-4", props.featured && "relative overflow-hidden ring-2 ring-[#7202fd]/25 dark:ring-[#c9a7ff]/25")}>
      {props.featured && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#f5f0ff] to-transparent dark:from-[#2a1850]/60" />}
      <div className="relative flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ede9fe] to-[#fae8ff] text-[#7202fd] dark:from-[#251a4a] dark:to-[#33183f] dark:text-[#d6b8ff]"><props.icon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">{props.title}</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">{props.text}</p>
        </div>
      </div>
      {props.status && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[12px] font-semibold text-[#047857] dark:bg-[#064e3b]/60 dark:text-[#6ee7b7]"><span aria-hidden className="size-1.5 rounded-full bg-[#10b981]" />{props.status}</p>}
      {props.limit && <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-[12px] text-ink-3">{props.limit}</p>}
      {error && <p role="alert" className="mt-3 text-[12.5px] text-bad">{error}</p>}
      {ok && <p className="mt-3 text-[12.5px] font-medium text-good">{props.doneText ?? "Unlocked! It’s ready to use."}</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[13px] font-bold tabular-nums text-[#7202fd] dark:text-[#c9a7ff]">{fmtPoints(props.cost)} points</span>
        <Button size="sm" variant="accent" disabled={pending || short || props.maxed || !props.canRedeem} onClick={redeem}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}{props.maxed ? (props.maxedLabel ?? "Limit reached") : short ? `${fmtPoints(props.cost - props.balance)} to go` : "Unlock"}
        </Button>
      </div>
    </Card>
  );
}
