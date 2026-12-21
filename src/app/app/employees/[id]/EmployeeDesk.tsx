"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarHeart, Clock, Inbox as InboxIcon, Crown, CalendarRange, Check, ChevronDown, ClipboardPaste, History, HeartHandshake, Megaphone, Newspaper, RotateCcw, Send, UserPlus, Sparkles, Star, Tag, Trash2, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SceneStage } from "@/components/app/team/SceneStage";
import { memberById, type MemberId } from "@/lib/employees/roster";
import { setQuery } from "@/lib/url-state";
import { AdsOut } from "@/components/employees/ads/AdsOut";
import { EmailOut } from "@/components/employees/email/EmailOut";
import { AD_GOALS, BUDGET, CURRENCIES, monthly, splitBudget } from "@/lib/employees/ads";
import { CompetitorsOut, ReceptionOut, Field, inputCls, EnquiryOut, SocialOut, SeoOut, ReviewOut, Segmented, Stars } from "@/components/employees/Results";
import {
  AI_TEAM_PLAN, EMPLOYEES, TONES, employeeById, isEmailGoal,
  type AdChannel, type AdGoal, type EmailGoal, type Employee, type EmployeeId, type EmployeeResult, type Tone,
} from "@/lib/employees/roster";
import type { DeskLead, DeskReview, SiteScore, WorkRow } from "@/lib/employees/briefing";
import { setOnDuty, setWorkStatus } from "@/app/actions/employees";
import { cn, formatDateTime } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";
import { ReceptionPanel, ReceptionPreview } from "@/components/employees/reception/ReceptionPanel";
import type { ReceptionSettings } from "@/lib/employees/reception";

type Site = { id: string; name: string; live: boolean };
type Props = {
  employeeId: EmployeeId; sites: Site[]; scores: SiteScore[]; leads: DeskLead[]; reviews: DeskReview[]; work: WorkRow[];
  duty: boolean | null; canEdit: boolean; initialLead?: string; initialReview?: string; locked?: boolean; guest?: boolean;
  reception?: ReceptionSettings; business?: string;
  /** Shown inside another teammate's page (Ace's marketing hub): no header, and in their colours. */
  embed?: boolean; look?: MemberId;
  /** Opened from the sidebar on a part of the desk: its history, or one kind of email. */
  initialShow?: string; initialGoal?: string;
};
type Out = { r: EmployeeResult; live: boolean; fallback?: boolean; workId: string | null; siteId: string; run: number };

const DONE: Record<EmployeeId, string> = {
  enquiry: "Here's your reply. Change anything you like, then send it.",
  review: "Here's a reply you can be proud of. Edit it if you like, then post it.",
  social: "Your posts are ready! Copy them into each app and add the photo.",
  seo: "All checked. Here's how your pages could look in Google.",
  email: "Done! Pick a subject line, check the spam check, then copy it into your email tool.",
  competitors: "I've had a good look. Here's how you compare, and where you can stand out.",
  reception: "Here's my text back. Change anything you like, then approve it.",
  ads: "Bullseye! Here are your ads. Tweak any line, then copy them into your ad accounts.",
};
const DUTY_TEXT: Partial<Record<EmployeeId, string>> = {
  enquiry: "When you open Work Office App, I draft replies to new enquiries. Nothing is sent without you.",
  review: "When you open Work Office App, I draft replies to new reviews. Nothing is posted without you.",
};
const GOALS: { value: EmailGoal; label: string; desc: string; icon: ReactNode; placeholder: string }[] = [
  { value: "newsletter", label: "Newsletter", desc: "A friendly update", icon: <Newspaper />, placeholder: "e.g. we've hired a new stylist and opened on Sundays" },
  { value: "offer", label: "Special offer", desc: "A deal for your list", icon: <Tag />, placeholder: "e.g. 20% off all treatments until Sunday" },
  { value: "event", label: "Event invite", desc: "Get people along", icon: <CalendarHeart />, placeholder: "e.g. late-night opening on Friday 12th from 6pm" },
  { value: "announcement", label: "Big news", desc: "Something new", icon: <Megaphone />, placeholder: "e.g. we've moved to a bigger studio on the high street" },
];
const SERIES: typeof GOALS = [
  { value: "welcome", label: "Welcome series", desc: "3 emails for new subscribers", icon: <UserPlus />, placeholder: "e.g. new subscribers get 10% off their first visit" },
  { value: "thanks", label: "After-visit series", desc: "Thank you, review, come back", icon: <HeartHandshake />, placeholder: "e.g. our Google reviews link is g.page/r/... and most people come back every 6 weeks" },
  { value: "winback", label: "Win-back series", desc: "3 emails for old customers", icon: <RotateCcw />, placeholder: "e.g. we've added Sunday openings and a new loyalty card" },
];

/** Pages that belong to a teammate's job, now that they're not in the sidebar. */
const RELATED: Partial<Record<EmployeeId, { href: string; label: string }>> = {
  enquiry: { href: "/app/leads", label: "All enquiries" },
  reception: { href: "/app/calendar", label: "Calendar and opening hours" },
};

export function EmployeeDesk(props: Props) {
  const base = employeeById(props.employeeId)!;
  const lookOf = props.look ? memberById(props.look) : undefined;
  const e: Employee = lookOf ? { ...base, name: lookOf.name, role: lookOf.title, colors: lookOf.colors } : base;
  const jobs = EMPLOYEES.filter((j) => j.member === e.member);
  const router = useRouter();
  const [tab, setTabState] = useState<"work" | "history">(props.initialShow === "history" ? "history" : "work");
  // The address keeps up, so the sidebar shows where you are (not when shown inside Ace's page).
  const setTab = (t: "work" | "history") => { setTabState(t); if (!props.embed) setQuery("show", t === "history" ? t : null); };
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState("");
  const [out, setOut] = useState<Out | null>(null);
  const [runs, setRuns] = useState(0);
  const [work, setWork] = useState(props.work);
  const [duty, setDuty] = useState(props.duty);

  const [siteId, setSiteId] = useState(props.sites[0]?.id ?? "");
  const [tone, setTone] = useState<Tone>("friendly");
  // Pip and Millie: the inbox
  const firstPick = props.employeeId === "enquiry"
    ? (props.initialLead && props.leads.some((l) => l.id === props.initialLead) ? props.initialLead : props.leads[0]?.id)
    : (props.initialReview && props.reviews.some((r) => r.id === props.initialReview) ? props.initialReview : props.reviews.find((r) => !r.reply)?.id ?? props.reviews[0]?.id);
  const [pick, setPick] = useState<string>(firstPick ?? "paste");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  // Ziggy
  const [socialTile, setSocialTile] = useState<"week" | "promote" | "everywhere" | null>(null);
  const [topic, setTopic] = useState("");
  // Ziggy
  const [goal, setGoalState] = useState<EmailGoal | null>(isEmailGoal(props.initialGoal) ? props.initialGoal : null);
  const setGoal = (g: EmailGoal) => { setGoalState(g); setQuery("goal", g); };
  // A sidebar link to another part of this desk moves straight there.
  const [seen, setSeen] = useState({ show: props.initialShow, goal: props.initialGoal });
  if (seen.show !== props.initialShow || seen.goal !== props.initialGoal) {
    setSeen({ show: props.initialShow, goal: props.initialGoal });
    if (seen.show !== props.initialShow) setTabState(props.initialShow === "history" ? "history" : "work");
    if (seen.goal !== props.initialGoal && isEmailGoal(props.initialGoal)) { setGoalState(props.initialGoal); setTabState("work"); }
  }
  const [details, setDetails] = useState("");
  // Competitors
  const [rivals, setRivals] = useState(["", "", ""]);
  // Ace
  const [adGoal, setAdGoal] = useState<AdGoal>("enquiries");
  const [promote, setPromote] = useState("");
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState(BUDGET.start);
  const [currency, setCurrency] = useState<string>("£");
  const [channels, setChannels] = useState<AdChannel[]>(props.embed ? ["google"] : ["meta", "google"]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setLine((n) => (n + 1) % e.working.length), 1600);
    return () => clearInterval(t);
  }, [busy, e.working.length]);

  // Drafts already written for each enquiry or review
  const drafts = useMemo(() => new Map(work.filter((w) => w.source_id).map((w) => [w.source_id!, w])), [work]);
  const readyCount = work.filter((w) => w.status === "ready" && w.source_id).length;
  const history = work.filter((w) => w.employee === e.id);

  async function run(body: Record<string, unknown>, forSite = siteId) {
    if (busy) return;
    setBusy(true); setLine(0); setError(""); setOut(null);
    try {
      const res = await fetch("/api/employees", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ employee: e.id, siteId: forSite, tone, ...body }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.result) { setError(j.error || "Something went wrong. Please try again."); return; }
      const n = runs + 1; setRuns(n);
      setOut({ r: j.result, live: !!j.live, fallback: !!j.fallback, workId: j.workId ?? null, siteId: forSite, run: n });
      if (j.workId) {
        const src = typeof body.leadId === "string" ? { source: "lead" as const, source_id: body.leadId } : typeof body.reviewId === "string" ? { source: "review" as const, source_id: body.reviewId } : { source: null, source_id: null };
        setWork((w) => [{ id: j.workId, site_id: forSite, employee: e.id, ...src, title: "", result: j.result.data, live: !!j.live, status: "ready" as const, created_at: new Date().toISOString() }, ...w.filter((x) => x.id !== j.workId)]);
      }
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const noSites = props.sites.length === 0;
  const say = error || (busy ? e.working[line] : out ? DONE[e.id] : (e.id === "enquiry" || e.id === "review") && readyCount
    ? (readyCount === 1 ? "I've drafted 1 reply for you. Check it and send it when you're happy." : `I've drafted ${readyCount} replies for you. Check them and send when you're happy.`)
    : e.hello);
  const mood = busy ? "working" : out ? "happy" : "idle";
  const grad = `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`;

  return (
    <div className="animate-fade-up">
      {!props.embed && <>
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>

      {/* Who they are */}
      <section className="relative overflow-hidden rounded-[28px] p-5 ring-1 ring-line sm:p-7" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${e.colors.soft}, var(--color-panel, #fff) 60%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full blur-3xl" style={{ background: `${e.colors.from}33` }} />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex shrink-0 justify-center"><EmployeeAvatar id={e.member} mood={mood} className="size-36 sm:size-40" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: e.colors.rim }}>{e.role}</p>
            <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.035em]">{e.name}</h1>
            <p className="mt-1 text-[15px] italic text-ink-2">“{e.catchphrase}”</p>
            <div role="status" aria-live="polite"
              className={cn("mt-4 inline-flex max-w-xl items-start gap-2 rounded-2xl rounded-ss-sm px-4 py-2.5 text-[15px] leading-snug shadow-card ring-1", error ? "bg-red-50 text-red-800 ring-red-200" : "bg-panel ring-line")}>
              {busy && <span className="mt-1.5 inline-flex shrink-0 gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>}
              <span>{say}</span>
            </div>
          </div>
          {/* Their job, acted out live, for this business */}
          {e.member !== "caspa" && (
            <div className="hidden w-[300px] shrink-0 overflow-hidden rounded-2xl shadow-card ring-1 ring-line xl:block">
              <SceneStage member={memberById(e.member)!} name={props.sites[0]?.name ?? "Your business"} host={props.sites[0]?.name ?? ""} zoom={1.05} label={`${e.name} at work`} className="h-[170px]" />
            </div>
          )}
          {duty !== null && !props.locked && (
            <div className="rounded-2xl bg-panel/80 p-4 ring-1 ring-line backdrop-blur sm:w-64">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-[14px] font-semibold">{duty ? "On duty" : "Off duty"}</span>
                <button type="button" role="switch" aria-checked={duty} aria-label="On duty" disabled={!props.canEdit}
                  onClick={async () => { const next = !duty; setDuty(next); const r = await setOnDuty(e.id as "enquiry" | "review", next); if (!r.ok) setDuty(!next); }}
                  className="relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50" style={{ background: duty ? e.colors.rim : "#d4d4d8" }}>
                  <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", duty ? "start-[22px]" : "start-0.5")} />
                </button>
              </label>
              <p className="mt-1.5 text-[12.5px] leading-snug text-ink-3">{DUTY_TEXT[e.id]}</p>
            </div>
          )}
        </div>
      </section>
      </>}

      {/* Teammates and tabs */}
      <div className={cn("flex flex-wrap items-center justify-between gap-3", !props.embed && "mt-5")}>
        <div className="flex flex-wrap items-center gap-1">
        <div className="inline-flex gap-1 rounded-full bg-soft p-1">
          <TabBtn on={tab === "work"} onClick={() => setTab("work")} e={e}><Wand2 className="size-4" />New job</TabBtn>
          <TabBtn on={tab === "history"} onClick={() => setTab("history")} e={e}><History className="size-4" />History{history.length ? ` (${history.length})` : ""}</TabBtn>
        </div>
          {!props.embed && DESK_LINKS[e.id]?.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold text-ink-3 transition hover:text-ink">
              <l.icon className="size-4" />{l.label}<ArrowUpRight className="size-3.5 opacity-60" />
            </Link>
          ))}
        </div>
        {/* Someone with more than one job  can switch between them here */}
        {jobs.length > 1 && !props.embed && (
          <div className="inline-flex gap-1 rounded-full bg-soft p-1">
            {jobs.map((j) => (
              <Link key={j.id} href={`/app/employees/${j.id}`} aria-current={j.id === e.id ? "page" : undefined}
                className={cn("rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition", j.id === e.id ? "bg-panel shadow-card" : "text-ink-3 hover:text-ink")}
                style={j.id === e.id ? { color: e.colors.rim } : undefined}>{j.label}</Link>
            ))}
          </div>
        )}
        {RELATED[e.id] && !props.embed && (
          <Link href={RELATED[e.id]!.href} className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13.5px] font-semibold shadow-card ring-1 ring-line transition hover:bg-soft" style={{ color: e.colors.rim }}>
            {RELATED[e.id]!.label}<ArrowRight className="size-4" />
          </Link>
        )}
      </div>

      {props.embed && (error || busy) && (
        <p role={error ? "alert" : "status"} className={cn("mt-3 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[14px]", error ? "bg-red-50 text-red-800" : "bg-soft text-ink-2")}>
          {busy && <span className="inline-flex shrink-0 gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>}
          {error || e.working[line]}
        </p>
      )}
      <div className="mt-4">
        {props.locked && tab === "work" ? (<>
          <Panel className="relative overflow-hidden p-8 text-center">
            <div aria-hidden className="pointer-events-none absolute -top-24 start-1/2 size-72 -translate-x-1/2 rounded-full blur-3xl" style={{ background: `${e.colors.from}33` }} />
            <p className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}><Crown className="size-3.5" />{`${AI_TEAM_PLAN} plan`}</p>
            <p className="relative mt-3 text-[18px] font-semibold">{`${e.name} works on the ${AI_TEAM_PLAN} plan.`}</p>
            <p className="relative mx-auto mt-1 max-w-md text-[14px] text-ink-3">{`Upgrade to ${AI_TEAM_PLAN} and your whole AI team gets to work, learning your business from your website. Nothing is sent or posted without you.`}</p>
            <div className="relative mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>{`See the ${AI_TEAM_PLAN} plan`}</Link>
              {POINTS_ON && !props.guest && <Link href="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-soft px-4 py-2 text-[14px] font-semibold text-ink transition hover:bg-black/[.06]">Upgrade with Work Office Points</Link>}
            </div>
          </Panel>
          {e.id === "reception" && <div className="mt-4"><ReceptionPreview e={e} /></div>}
        </>) : noSites ? (
          <Panel className="p-8 text-center">
            <p className="text-[16px] font-semibold">I learn your business from your website.</p>
            <p className="mt-1 text-[14px] text-ink-3">Create one first (it only takes a minute), then come back and I&apos;ll get to work.</p>
            <Link href="/app/website/new" className="mt-4 inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: grad }}>Create a website</Link>
          </Panel>
        ) : tab === "history" ? (
          <HistoryList e={e} rows={history} canEdit={props.canEdit} sites={props.sites} onDismiss={(id) => setWork((w) => w.filter((x) => x.id !== id))} />
        ) : e.id === "reception" && props.reception ? (
          <div className="space-y-4">
            <ReceptionPanel e={e} siteId={siteId} business={props.business ?? ""} initial={props.reception} busy={busy} canEdit={props.canEdit}
              run={(b) => run(b)} go={(g) => <Go e={e} busy={g.busy} disabled={g.disabled} onClick={g.onClick}>{g.children}</Go>} />
            {out && <ResultBlock e={e} out={out} canEdit={props.canEdit} />}
          </div>
        ) : (e.id === "enquiry" || e.id === "review") ? (
          <Inbox {...{ e, props, pick, setPick, drafts, busy, run, out, tone, setTone, siteId, setSiteId, name, setName, message, setMessage, rating, setRating, grad }} />
        ) : (
          <div className="space-y-4">
            {props.sites.length > 1 && e.id !== "seo" && <SitePicker sites={props.sites} siteId={siteId} setSiteId={setSiteId} />}

            {e.id === "social" && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Tile e={e} icon={<CalendarRange />} title="Plan this week" desc="2 posts each for Instagram and Facebook" on={socialTile === "week"} disabled={busy || !props.canEdit}
                    onClick={() => { setSocialTile("week"); run({ count: 2, platforms: ["instagram", "facebook"] }); }} />
                  <Tile e={e} icon={<Megaphone />} title="Promote something" desc="Tell me what, and I'll do the rest" on={socialTile === "promote"} disabled={busy || !props.canEdit}
                    onClick={() => setSocialTile("promote")} />
                  <Tile e={e} icon={<Send />} title="One post everywhere" desc="1 post each for Instagram, Facebook and LinkedIn" on={socialTile === "everywhere"} disabled={busy || !props.canEdit}
                    onClick={() => { setSocialTile("everywhere"); run({ count: 1, platforms: ["instagram", "facebook", "linkedin"] }); }} />
                </div>
                {socialTile === "promote" && (
                  <Panel className="animate-fade-up p-5">
                    <Field label="What should we shout about?" hint="An offer, something new, an event, a busy week ahead…">
                      <input autoFocus value={topic} onChange={(x) => setTopic(x.target.value)} maxLength={600} placeholder="e.g. our new autumn menu, 10% off this weekend…" className={inputCls}
                        onKeyDown={(x) => { if (x.key === "Enter" && topic.trim()) run({ topic, count: 2, platforms: ["instagram", "facebook"] }); }} />
                    </Field>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {["A new service", "This week's special", "Behind the scenes", "A customer favourite", "Meet the team"].map((x) => (
                        <button key={x} type="button" onClick={() => setTopic(x)} className="rounded-full bg-soft px-3 py-1 text-[12.5px] text-ink-2 transition hover:bg-line">{x}</button>
                      ))}
                    </div>
                    <Go e={e} busy={busy} disabled={!topic.trim() || !props.canEdit} onClick={() => run({ topic, count: 2, platforms: ["instagram", "facebook"] })}>Plan my posts</Go>
                  </Panel>
                )}
              </>
            )}

            {e.id === "seo" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {props.scores.map((s) => (
                  <Panel key={s.id} className="flex flex-col p-5">
                    <div className="flex items-center gap-4">
                      <ScoreRing e={e} score={s.score} total={s.total} />
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-semibold">{s.name}</p>
                        <p className="text-[13px] text-ink-3">{s.score === s.total ? "Every search basic is in place" : s.total - s.score === 1 ? "1 thing to fix" : `${s.total - s.score} things to fix`}</p>
                      </div>
                    </div>
                    {s.misses.length > 0 && <ul className="mt-3 space-y-1">{s.misses.slice(0, 3).map((m) => <li key={m} className="flex gap-2 text-[13px] text-ink-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-400" />{m}</li>)}</ul>}
                    <div className="mt-auto pt-4">
                      <Go e={e} busy={busy && siteId === s.id} disabled={busy || !props.canEdit} onClick={() => { setSiteId(s.id); run({}, s.id); }}>{s.score === s.total ? "Polish my titles" : `Fix it with ${e.name}`}</Go>
                    </div>
                  </Panel>
                ))}
              </div>
            )}

            {e.id === "email" && (
              <>
                <p className="text-[13px] font-semibold text-ink-2">One email to send now</p>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {GOALS.map((g) => <Tile key={g.value} e={e} icon={g.icon} title={g.label} desc={g.desc} on={goal === g.value} disabled={busy} onClick={() => setGoal(g.value)} />)}
                </div>
                <p className="pt-1 text-[13px] font-semibold text-ink-2">Emails that send themselves</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {SERIES.map((g) => <Tile key={g.value} e={e} icon={g.icon} title={g.label} desc={g.desc} on={goal === g.value} disabled={busy} onClick={() => setGoal(g.value)} />)}
                </div>
                {goal && (
                  <Panel className="animate-fade-up p-5">
                    <Field label={SERIES.some((g) => g.value === goal) ? "Anything I should know?" : "What's the news?"} hint="Optional, but the more you tell me, the better. Add dates, offers or anything people should know.">
                      <textarea autoFocus value={details} onChange={(x) => setDetails(x.target.value)} maxLength={1500} rows={3} className={inputCls} placeholder={[...GOALS, ...SERIES].find((g) => g.value === goal)!.placeholder} />
                    </Field>
                    <div className="mt-3"><Segmented options={TONES} value={tone} onChange={setTone} e={e} /></div>
                    <Go e={e} busy={busy} disabled={!props.canEdit} onClick={() => run({ goal, details })}>{SERIES.some((g) => g.value === goal) ? "Write my 3 emails" : "Write my email"}</Go>
                  </Panel>
                )}
              </>
            )}

            {e.id === "competitors" && (
              <Panel className="p-5">
                <Field label="Your competitors' websites" hint="Up to 3. I only read their public home page, and nothing is sent to them.">
                  <div className="space-y-2">
                    {rivals.map((r, i) => (
                      <input key={i} value={r} onChange={(x) => setRivals((v) => v.map((y, j) => (j === i ? x.target.value : y)))} maxLength={300} inputMode="url" autoComplete="off"
                        placeholder={["e.g. www.competitor-one.co.uk", "Another competitor (optional)", "And one more (optional)"][i]} className={inputCls} aria-label={`Competitor website ${i + 1}`} />
                    ))}
                  </div>
                </Field>
                <div className="mt-3">
                  <Field label="Anything I should know?" hint="Optional. For example, what you think makes you different.">
                    <textarea value={details} onChange={(x) => setDetails(x.target.value)} maxLength={1500} rows={2} className={inputCls} placeholder="e.g. we're the only one open on Sundays" />
                  </Field>
                </div>
                <Go e={e} busy={busy} disabled={!rivals.some((r) => r.trim()) || !props.canEdit} onClick={() => run({ urls: rivals.filter((r) => r.trim()), details })}>Check my competitors</Go>
              </Panel>
            )}

            {e.id === "ads" && (
              <Panel className="space-y-4 p-5">
                <Field label="What do you want more of?">
                  <div className="grid gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Goal">
                    {AD_GOALS.map((g) => (
                      <button key={g.value} type="button" role="radio" aria-checked={adGoal === g.value} onClick={() => setAdGoal(g.value)}
                        className={cn("rounded-2xl p-3 text-start ring-1 transition", adGoal === g.value ? "ring-transparent" : "ring-line hover:bg-soft")}
                        style={adGoal === g.value ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}` } : undefined}>
                        <span className="block text-[14px] font-semibold" style={adGoal === g.value ? { color: e.colors.face } : undefined}>{g.label}</span>
                        <span className="block text-[12.5px] text-ink-3">{g.desc}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="What should the ads promote?" hint="Optional. Leave it empty for your main services.">
                    <input value={promote} onChange={(x) => setPromote(x.target.value)} maxLength={200} className={inputCls} placeholder={adGoal === "offer" ? "e.g. 20% off puppy trims in March" : "e.g. puppy trims"} />
                  </Field>
                  <Field label="Where are your customers?" hint="Optional. I'll use the town from your website.">
                    <input value={area} onChange={(x) => setArea(x.target.value)} maxLength={60} className={inputCls} placeholder="e.g. Leeds" />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Where should the ads go?">
                    <div className="flex flex-wrap gap-2">
                      {([["meta", "Facebook and Instagram"], ["google", "Google search"]] as const).map(([c, label]) => {
                        const on = channels.includes(c);
                        return (
                          <button key={c} type="button" role="checkbox" aria-checked={on}
                            onClick={() => setChannels((xs) => (on ? (xs.length > 1 ? xs.filter((x) => x !== c) : xs) : [...xs, c]))}
                            className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13.5px] ring-1 transition", on ? "font-semibold ring-transparent" : "text-ink-2 ring-line hover:bg-soft")}
                            style={on ? { background: e.colors.soft, color: e.colors.face, boxShadow: `inset 0 0 0 1.5px ${e.colors.rim}` } : undefined}>
                            <span className={cn("flex size-4 items-center justify-center rounded border", on ? "border-transparent text-white" : "border-line")} style={on ? { background: e.colors.rim } : undefined}>{on && <Check className="size-3" />}</span>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  <Field label="Daily budget" hint={(() => { const sp = splitBudget(budget, channels, adGoal); return sp.meta && sp.google ? `About ${currency}${monthly(budget)} a month: ${currency}${sp.meta} a day on Facebook and Instagram, ${currency}${sp.google} on Google.` : `About ${currency}${monthly(budget)} a month.`; })()}>
                    <div className="flex gap-2">
                      <select value={currency} onChange={(x) => setCurrency(x.target.value)} aria-label="Currency" className="rounded-xl border border-line bg-panel px-2.5 text-[15px]">
                        {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input type="number" inputMode="decimal" min={BUDGET.min} max={BUDGET.max} step={0.5} value={budget} aria-label="Daily budget"
                        onChange={(x) => setBudget(Math.min(BUDGET.max, Math.max(0, Number(x.target.value) || 0)))} className={inputCls} />
                    </div>
                  </Field>
                </div>
                <Go e={e} busy={busy} disabled={!props.canEdit || budget < BUDGET.min} onClick={() => run({ goal: adGoal, promote, area, budget, currency, channels })}>Write my ads</Go>
              </Panel>
            )}

            {out && <ResultBlock e={e} out={out} canEdit={props.canEdit} />}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Pip and Millie: an inbox with drafts */

function Inbox({ e, props, pick, setPick, drafts, busy, run, out, tone, setTone, siteId, setSiteId, name, setName, message, setMessage, rating, setRating, grad }: {
  e: Employee; props: Props; pick: string; setPick: (v: string) => void; drafts: Map<string, WorkRow>; busy: boolean;
  run: (b: Record<string, unknown>, s?: string) => void; out: Out | null; tone: Tone; setTone: (t: Tone) => void;
  siteId: string; setSiteId: (v: string) => void; name: string; setName: (v: string) => void; message: string; setMessage: (v: string) => void;
  rating: number; setRating: (n: number) => void; grad: string;
}) {
  const enquiry = e.id === "enquiry";
  const items = enquiry
    ? props.leads.map((l) => ({ id: l.id, site: l.site_id, who: l.name || "Visitor", text: l.message, date: l.created_at, rating: 0, email: l.email, handled: !!l.read_at }))
    : props.reviews.map((r) => ({ id: r.id, site: r.site_id, who: r.name || "Customer", text: r.body, date: r.created_at, rating: r.rating, email: "", handled: !!r.reply }));
  const current = items.find((i) => i.id === pick);
  const draft = current ? drafts.get(current.id) : undefined;
  // What to show on the right: a fresh result for this item, else the saved draft.
  const shown: Out | null = out && current && (out.r.employee === e.id) && pickMatches(out, current.id, drafts)
    ? out
    : draft && current ? { r: { employee: e.id, data: draft.result } as EmployeeResult, live: draft.live, workId: draft.id, siteId: draft.site_id ?? "", run: 0 } : (pick === "paste" ? out : null);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
      <Panel className="h-fit overflow-hidden">
        <button type="button" onClick={() => setPick("paste")}
          className={cn("flex w-full items-center gap-3 border-b border-line px-4 py-3.5 text-start transition", pick === "paste" ? "bg-soft" : "hover:bg-soft/60")}>
          <span className="flex size-9 items-center justify-center rounded-xl text-white" style={{ background: grad }}><ClipboardPaste className="size-4" /></span>
          <span><span className="block text-[14px] font-semibold">{enquiry ? "Paste a message" : "Paste a review"}</span><span className="block text-[12.5px] text-ink-3">{enquiry ? "From email, WhatsApp or anywhere" : "From Google, Facebook or anywhere"}</span></span>
        </button>
        {items.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13.5px] text-ink-3">{enquiry ? "No enquiries yet. When people use the contact forms on your websites, they'll show up here." : "No reviews yet. When customers review you with the Reviews app, they'll show up here."}</p>
        ) : (
          <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
            {items.map((i) => {
              const d = drafts.get(i.id);
              const chip = d?.status === "done" || (i.handled && !enquiry) ? { t: enquiry ? "Sent" : "Replied", c: "bg-soft text-ink-3" }
                : d ? { t: "Draft ready", c: "" } : !i.handled ? { t: enquiry ? "New" : "Needs a reply", c: "bg-soft text-ink-2" } : null;
              return (
                <li key={i.id}>
                  <button type="button" onClick={() => setPick(i.id)} aria-pressed={pick === i.id}
                    className={cn("block w-full px-4 py-3 text-start transition", pick === i.id ? "bg-soft" : "hover:bg-soft/60")}
                    style={pick === i.id ? { boxShadow: `inset 3px 0 0 ${e.colors.rim}` } : undefined}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">{!enquiry && <Stars n={i.rating} />}<span className="truncate text-[14px] font-semibold">{i.who}</span></span>
                      {chip && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", chip.c)} style={chip.t === "Draft ready" ? { background: e.colors.soft, color: e.colors.face } : undefined}>{chip.t}</span>}
                    </span>
                    {i.text && <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-3">{i.text}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div className="min-w-0 space-y-3">
        {pick === "paste" || !current ? (
          <Panel className="p-5">
            {props.sites.length > 1 && <div className="mb-3"><SitePicker sites={props.sites} siteId={siteId} setSiteId={setSiteId} /></div>}
            {!enquiry && (
              <div className="mb-3 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
                    <Star className={cn("size-6 transition", n <= rating ? "fill-amber-400 text-amber-400" : "text-ink-3/40")} />
                  </button>
                ))}
              </div>
            )}
            <div className="space-y-3">
              <input value={name} onChange={(x) => setName(x.target.value)} maxLength={120} placeholder={enquiry ? "Their name" : "Reviewer's name"} aria-label={enquiry ? "Their name" : "Reviewer's name"} className={inputCls} />
              <textarea value={message} onChange={(x) => setMessage(x.target.value)} maxLength={4000} rows={5} className={inputCls}
                placeholder={enquiry ? "Paste the message you got, from email, WhatsApp or anywhere…" : "Paste the review, from Google, Facebook or anywhere…"} aria-label={enquiry ? "Message" : "Review"} />
            </div>
            <div className="mt-3"><Segmented options={TONES} value={tone} onChange={setTone} e={e} /></div>
            <Go e={e} busy={busy} disabled={message.trim().length < 3 || !props.canEdit} onClick={() => run({ name, message, rating })}>{enquiry ? "Write my reply" : "Write the reply"}</Go>
          </Panel>
        ) : (
          <>
            <Panel className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-[14.5px] font-semibold">{!enquiry && <Stars n={current.rating} />}{current.who}{current.email && <span className="font-normal text-ink-3">· {current.email}</span>}</p>
                <span className="text-[12px] text-ink-3">{formatDateTime(current.date)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{current.text || "(No written comment)"}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <Segmented options={TONES} value={tone} onChange={setTone} e={e} />
                <button type="button" disabled={busy || !props.canEdit} onClick={() => run(enquiry ? { leadId: current.id } : { reviewId: current.id }, current.site)}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold text-white transition hover:brightness-105 disabled:opacity-50" style={{ background: grad }}>
                  <Sparkles className={cn("size-4", busy && "animate-spin")} />{busy ? "Working on it…" : shown ? "Write another version" : enquiry ? "Write my reply" : "Write the reply"}
                </button>
              </div>
            </Panel>
            {!shown && !busy && <p className="px-1 text-[13.5px] text-ink-3">{enquiry ? "I haven't written this one yet. Press the button and I'll draft it in seconds." : "I haven't written this one yet. Press the button and I'll have a reply ready in seconds."}</p>}
          </>
        )}
        {shown && <ResultBlock e={e} out={shown} canEdit={props.canEdit} to={current?.email || undefined} reviewId={!enquiry ? current?.id : undefined} />}
      </div>
    </div>
  );
}

function pickMatches(out: Out, id: string, drafts: Map<string, WorkRow>) {
  return !!out.workId && drafts.get(id)?.id === out.workId;
}

/* ------------------------------------------------------------ results and history */

function ResultBlock({ e, out, canEdit, to, reviewId }: { e: Employee; out: Out; canEdit: boolean; to?: string; reviewId?: string }) {
  return (
    <div className="animate-fade-up space-y-3">
      {!out.live && (
        <p className="rounded-xl bg-soft px-3.5 py-2 text-[13px] text-ink-3">
          {out.fallback ? "My AI was busy, so this is a template draft." : "This is a template draft."} Read it through and change anything before you use it.
        </p>
      )}
      {out.r.employee === "enquiry" && <EnquiryOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} to={to} workId={out.workId} canEdit={canEdit} />}
      {out.r.employee === "review" && <ReviewOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} reviewId={reviewId} canEdit={canEdit} workId={out.workId} />}
      {out.r.employee === "social" && <SocialOut key={`${out.workId}${out.run}`} data={out.r.data} />}
      {out.r.employee === "seo" && <SeoOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} siteId={out.siteId} canEdit={canEdit} workId={out.workId} />}
      {out.r.employee === "email" && <EmailOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} />}
      {out.r.employee === "competitors" && <CompetitorsOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} />}
      {out.r.employee === "ads" && <AdsOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} />}
      {out.r.employee === "reception" && <ReceptionOut key={`${out.workId}${out.run}`} e={e} data={out.r.data} workId={out.workId} canEdit={canEdit} />}
    </div>
  );
}

function HistoryList({ e, rows, canEdit, sites, onDismiss }: { e: Employee; rows: WorkRow[]; canEdit: boolean; sites: Site[]; onDismiss: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(rows[0]?.id ?? null);
  if (!rows.length) return (
    <Panel className="p-8 text-center">
      <EmployeeAvatar id={e.member} className="mx-auto size-20" />
      <p className="mt-2 text-[15px] font-semibold">Nothing here yet</p>
      <p className="mt-1 text-[13.5px] text-ink-3">Everything I write for you is kept here, so you can come back to it any time.</p>
    </Panel>
  );
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  return (
    <div className="space-y-2">
      {rows.map((w) => (
        <Panel key={w.id} className="overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <button type="button" onClick={() => setOpen(open === w.id ? null : w.id)} aria-expanded={open === w.id} className="flex min-w-0 flex-1 items-center gap-3 text-start">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: e.colors.soft, color: e.colors.face }}>{w.status === "done" ? <Check className="size-4" /> : <Sparkles className="size-4" />}</span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold">{w.title || e.role}</span>
                <span className="block text-[12px] text-ink-3">{formatDateTime(w.created_at)}{w.site_id && siteName.get(w.site_id) ? ` · ${siteName.get(w.site_id)}` : ""}{w.status === "done" ? " · Done" : ""}{w.live ? "" : " · Template"}</span>
              </span>
              <ChevronDown className={cn("ms-auto size-4 shrink-0 text-ink-3 transition", open === w.id && "rotate-180")} />
            </button>
            {canEdit && (
              <button type="button" aria-label="Clear from history" title="Clear from history" onClick={async () => { const r = await setWorkStatus(w.id, "dismissed"); if (r.ok) onDismiss(w.id); }}
                className="rounded-lg p-1.5 text-ink-3 transition hover:bg-soft hover:text-ink"><Trash2 className="size-4" /></button>
            )}
          </div>
          {open === w.id && (
            <div className="border-t border-line bg-canvas/50 p-3">
              <ResultBlock e={e} out={{ r: { employee: w.employee, data: w.result } as EmployeeResult, live: true, workId: w.id, siteId: w.site_id ?? "", run: 0 }} canEdit={canEdit} reviewId={w.source === "review" ? w.source_id ?? undefined : undefined} />
            </div>
          )}
        </Panel>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ small parts */

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}

/** Related pages for each teammate, beside their tabs. */
const DESK_LINKS: Record<string, { label: string; href: string; icon: typeof Clock }[]> = {
  reception: [{ label: "Opening hours", href: "/app/calendar", icon: Clock }],
  enquiry: [{ label: "All enquiries", href: "/app/leads", icon: InboxIcon }],
  review: [{ label: "Get more reviews", href: "/app/employees/ads?tab=reviews", icon: Send }],
};

function TabBtn({ on, onClick, e, children }: { on: boolean; onClick: () => void; e: Employee; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] transition", on ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}
      style={on ? { color: e.colors.face } : undefined}>{children}</button>
  );
}

function Tile({ e, icon, title, desc, on, disabled, onClick }: { e: Employee; icon: ReactNode; title: string; desc: string; on: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on}
      className="group flex flex-col items-start rounded-[20px] bg-panel p-4 text-start shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-pop disabled:pointer-events-none disabled:opacity-60"
      style={on ? { boxShadow: `inset 0 0 0 2px ${e.colors.rim}` } : undefined}>
      <span className="flex size-10 items-center justify-center rounded-xl text-white [&>svg]:size-5" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>{icon}</span>
      <span className="mt-3 text-[15px] font-semibold">{title}</span>
      <span className="mt-0.5 text-[13px] leading-snug text-ink-3">{desc}</span>
    </button>
  );
}

function Go({ e, busy, disabled, onClick, children }: { e: Employee; busy: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || busy}
      className="mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-semibold text-white shadow-[0_8px_22px_-10px_var(--c)] transition hover:brightness-105 active:scale-[.98] disabled:opacity-50"
      style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`, ["--c" as string]: e.colors.rim }}>
      <Sparkles className={cn("size-4", busy && "animate-spin")} />{busy ? "Working on it…" : children}
    </button>
  );
}

function SitePicker({ sites, siteId, setSiteId }: { sites: Site[]; siteId: string; setSiteId: (v: string) => void }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-[13.5px]">
      <span className="font-semibold">Which website?</span>
      <select value={siteId} onChange={(x) => setSiteId(x.target.value)} className="rounded-full border border-line bg-panel px-3 py-1.5 text-[13.5px]">
        {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
  );
}

export function ScoreRing({ e, score, total, size = 64 }: { e: Employee; score: number; total: number; size?: number }) {
  return (
    <div className="relative flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: `conic-gradient(${e.colors.rim} ${(score / Math.max(1, total)) * 360}deg, rgba(120,120,140,.18) 0)` }}>
      <div className="flex flex-col items-center justify-center rounded-full bg-panel" style={{ width: size - 10, height: size - 10 }}>
        <span className="text-[17px] font-semibold leading-none">{score}/{total}</span>
      </div>
    </div>
  );
}

