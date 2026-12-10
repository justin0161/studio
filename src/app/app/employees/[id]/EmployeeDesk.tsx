"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardCopy, Mail, Send, Sparkles, Star, X } from "lucide-react";
import { EmployeeGhost } from "@/components/employees/EmployeeGhost";
import {
  EMAIL_GOALS, EMPLOYEES, PLATFORMS, TONES, employeeById,
  type EmailGoal, type Employee, type EmployeeId, type EmployeeResult, type IvyResult, type JunoResult, type MaeResult, type OllieResult, type Platform, type RexResult, type Tone,
} from "@/lib/employees/roster";
import { replyToReview } from "@/app/actions/app-data";
import { applySeoChanges } from "@/app/actions/employees";
import { cn, formatDateTime } from "@/lib/utils";

export type DeskLead = { id: string; site_id: string; name: string; email: string; message: string; read_at: string | null; created_at: string };
export type DeskReview = { id: string; site_id: string; name: string; rating: number; body: string; reply: string | null; created_at: string };
type Site = { id: string; name: string; live: boolean };

type Props = {
  employeeId: EmployeeId; sites: Site[]; leads: DeskLead[]; reviews: DeskReview[]; canEdit: boolean;
  initialLead?: string; initialReview?: string;
};

const ACTION: Record<EmployeeId, string> = {
  ivy: "Write my reply",
  rex: "Write the reply",
  juno: "Plan my posts",
  ollie: "Check my website",
  mae: "Write my email",
};

const DONE: Record<EmployeeId, string> = {
  ivy: "Here's your reply. Change anything you like, then send it.",
  rex: "Here's a reply you can be proud of. Edit it if you like, then post it.",
  juno: "Your posts are ready! Copy them into each app and add the photo.",
  ollie: "All checked. Here's how your pages could look in Google.",
  mae: "Done. Pick a subject line, then copy the email into your email tool.",
};

export function EmployeeDesk(props: Props) {
  const e = employeeById(props.employeeId)!;
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ r: EmployeeResult; live: boolean; fallback?: boolean; run: number } | null>(null);
  const [runs, setRuns] = useState(0);

  // Shared choices
  const [siteId, setSiteId] = useState(props.sites[0]?.id ?? "");
  const [tone, setTone] = useState<Tone>("friendly");
  // Ivy and Rex
  const [mode, setMode] = useState<"list" | "paste">(props.leads.length || props.reviews.length ? "list" : "paste");
  const [leadId, setLeadId] = useState(props.initialLead && props.leads.some((l) => l.id === props.initialLead) ? props.initialLead : props.leads.find((l) => !l.read_at)?.id ?? props.leads[0]?.id ?? "");
  const [reviewId, setReviewId] = useState(props.initialReview && props.reviews.some((r) => r.id === props.initialReview) ? props.initialReview : props.reviews.find((r) => !r.reply)?.id ?? props.reviews[0]?.id ?? "");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  // Juno
  const [topic, setTopic] = useState("");
  const [platforms, setPlatforms] = useState<Platform[]>(["instagram", "facebook"]);
  const [count, setCount] = useState(2);
  // Mae
  const [goal, setGoal] = useState<EmailGoal>("newsletter");
  const [details, setDetails] = useState("");

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setLine((n) => (n + 1) % e.working.length), 1600);
    return () => clearInterval(t);
  }, [busy, e.working.length]);

  const usingList = (e.id === "ivy" || e.id === "rex") && mode === "list";
  const ready =
    e.id === "ivy" ? (usingList ? !!leadId : message.trim().length >= 3 && !!siteId)
    : e.id === "rex" ? (usingList ? !!reviewId : message.trim().length >= 3 && !!siteId)
    : e.id === "juno" ? !!siteId && platforms.length > 0
    : !!siteId;

  async function work() {
    if (!ready || busy) return;
    setBusy(true); setLine(0); setError(""); setResult(null);
    const body = {
      employee: e.id, siteId, tone, name, message, rating, topic, platforms, count, goal, details,
      leadId: e.id === "ivy" && usingList ? leadId : undefined,
      reviewId: e.id === "rex" && usingList ? reviewId : undefined,
    };
    try {
      const res = await fetch("/api/employees", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.result) setError(j.error || "Something went wrong. Please try again.");
      else { setResult({ r: j.result, live: !!j.live, fallback: !!j.fallback, run: runs + 1 }); setRuns((n) => n + 1); }
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const noSites = props.sites.length === 0;
  const say = error ? error : busy ? e.working[line] : result ? DONE[e.id] : e.hello;

  return (
    <div className="animate-fade-up">
      <Link href="/app/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />AI team</Link>
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Who they are */}
        <aside className="h-fit overflow-hidden rounded-[24px] bg-panel shadow-card ring-1 ring-line lg:sticky lg:top-4">
          <div className="relative flex h-44 items-center justify-center" style={{ background: `radial-gradient(120% 100% at 50% 0%, ${e.colors.from}55, ${e.colors.soft} 70%)` }}>
            <EmployeeGhost employee={e} busy={busy} className="size-32 drop-shadow-[0_18px_28px_rgba(0,0,0,.18)]" />
          </div>
          <div className="p-5">
            <h1 className="text-[1.5rem] font-semibold tracking-[-0.03em]">{e.name}</h1>
            <p className="text-[13.5px] font-semibold" style={{ color: e.colors.rim }}>{e.role}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{e.personality}</p>
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">What I do</p>
            <ul className="mt-2 space-y-1.5">
              {e.does.map((d) => <li key={d} className="flex gap-2 text-[13.5px] text-ink-2"><Check className="mt-0.5 size-3.5 shrink-0" style={{ color: e.colors.rim }} />{d}</li>)}
            </ul>
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">The team</p>
            <div className="mt-2 flex gap-1.5">
              {EMPLOYEES.map((x) => (
                <Link key={x.id} href={`/app/employees/${x.id}`} aria-label={`${x.name}, ${x.role}`} aria-current={x.id === e.id ? "page" : undefined}
                  className={cn("flex size-11 items-center justify-center rounded-2xl transition", x.id === e.id ? "ring-2" : "opacity-70 hover:opacity-100")}
                  style={{ background: x.colors.soft, ...(x.id === e.id ? { boxShadow: `0 0 0 2px ${x.colors.rim}` } : {}) }}>
                  <EmployeeGhost employee={x} className="size-8" />
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Their desk */}
        <section className="min-w-0 space-y-4">
          <div className="flex items-start gap-3">
            <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: e.colors.soft }}><EmployeeGhost employee={e} busy={busy} className="size-8" /></span>
            <div role="status" aria-live="polite"
              className={cn("relative rounded-[20px] rounded-ss-md px-4 py-3 text-[15px] leading-snug shadow-card ring-1", error ? "bg-red-50 text-red-800 ring-red-200" : "bg-panel ring-line")}>
              {busy && <span className="me-2 inline-flex gap-1 align-middle">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>}
              {say}
            </div>
          </div>

          {noSites ? (
            <div className="rounded-[22px] bg-panel p-8 text-center shadow-card ring-1 ring-line">
              <p className="text-[16px] font-semibold">I learn your business from your website.</p>
              <p className="mt-1 text-[14px] text-ink-3">Create one first (it only takes a minute), then come back and I&apos;ll get to work.</p>
              <Link href="/app/create" className="mt-4 inline-flex rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>Create a website</Link>
            </div>
          ) : (
            <div className="rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
              {e.id === "ivy" && (
                <PickOrPaste e={e} mode={mode} setMode={setMode} hasList={props.leads.length > 0} listLabel="Your enquiries" pasteLabel="Paste a message">
                  {mode === "list" ? (
                    <div className="max-h-80 space-y-2 overflow-y-auto pe-1">
                      {props.leads.map((l) => (
                        <Choice key={l.id} e={e} on={leadId === l.id} onClick={() => setLeadId(l.id)}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold">{!l.read_at && <span className="me-1.5 inline-block size-2 rounded-full align-middle" style={{ background: e.colors.rim }} />}{l.name || "Visitor"}</span>
                            <span className="shrink-0 text-[12px] text-ink-3">{formatDateTime(l.created_at)}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-2">{l.message}</p>
                        </Choice>
                      ))}
                    </div>
                  ) : (
                    <Paste e={e} sites={props.sites} siteId={siteId} setSiteId={setSiteId} name={name} setName={setName} message={message} setMessage={setMessage} who="Their name" placeholder="Paste the message you got, from email, WhatsApp or anywhere…" />
                  )}
                </PickOrPaste>
              )}

              {e.id === "rex" && (
                <PickOrPaste e={e} mode={mode} setMode={setMode} hasList={props.reviews.length > 0} listLabel="Your reviews" pasteLabel="Paste a review">
                  {mode === "list" ? (
                    <div className="max-h-80 space-y-2 overflow-y-auto pe-1">
                      {props.reviews.map((r) => (
                        <Choice key={r.id} e={e} on={reviewId === r.id} onClick={() => setReviewId(r.id)}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2"><Stars n={r.rating} /><span className="truncate font-semibold">{r.name || "Customer"}</span></span>
                            {r.reply ? <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-medium text-ink-3">Replied</span> : <span className="shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}>Needs a reply</span>}
                          </div>
                          {r.body && <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-2">{r.body}</p>}
                        </Choice>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="mb-3 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
                            <Star className={cn("size-6 transition", n <= rating ? "fill-amber-400 text-amber-400" : "text-ink-3/40")} />
                          </button>
                        ))}
                      </div>
                      <Paste e={e} sites={props.sites} siteId={siteId} setSiteId={setSiteId} name={name} setName={setName} message={message} setMessage={setMessage} who="Reviewer's name" placeholder="Paste the review, from Google, Facebook or anywhere…" />
                    </>
                  )}
                </PickOrPaste>
              )}

              {e.id === "juno" && (
                <div className="space-y-4">
                  <SitePicker sites={props.sites} siteId={siteId} setSiteId={setSiteId} />
                  <Field label="What should we shout about?" hint="Optional. Leave it empty and I'll pick from your website.">
                    <input value={topic} onChange={(x) => setTopic(x.target.value)} maxLength={600} placeholder="e.g. our new autumn menu, 10% off this weekend…" className={inputCls} />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {["A new service", "This week's special", "Behind the scenes", "A customer favourite", "Meet the team"].map((x) => (
                        <button key={x} type="button" onClick={() => setTopic(x)} className="rounded-full bg-soft px-3 py-1 text-[12.5px] text-ink-2 transition hover:bg-line">{x}</button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Where do you post?">
                    <div className="flex flex-wrap gap-2">
                      {PLATFORMS.map((p) => {
                        const on = platforms.includes(p.value);
                        return (
                          <button key={p.value} type="button" aria-pressed={on}
                            onClick={() => setPlatforms((ps) => (on ? ps.filter((x) => x !== p.value) : [...ps, p.value]))}
                            className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ring-1 transition", on ? "text-white ring-transparent" : "bg-panel text-ink-2 ring-line hover:ring-line-2")}
                            style={on ? { background: PLATFORM_BG[p.value] } : undefined}>
                            {on && <Check className="size-3.5" />}{p.label}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  <Field label="Posts for each">
                    <Segmented options={[1, 2, 3].map((n) => ({ value: n, label: String(n) }))} value={count} onChange={setCount} e={e} />
                  </Field>
                </div>
              )}

              {e.id === "ollie" && (
                <div className="space-y-3">
                  <SitePicker sites={props.sites} siteId={siteId} setSiteId={setSiteId} />
                  <p className="text-[13.5px] text-ink-3">I&apos;ll read every page, score how it looks in search results and write better titles and descriptions. Nothing changes until you say so.</p>
                </div>
              )}

              {e.id === "mae" && (
                <div className="space-y-4">
                  <SitePicker sites={props.sites} siteId={siteId} setSiteId={setSiteId} />
                  <Field label="What kind of email?">
                    <Segmented options={EMAIL_GOALS} value={goal} onChange={setGoal} e={e} />
                  </Field>
                  <Field label="What's the news?" hint="The more you tell me, the better. Add dates, offers or anything people should know.">
                    <textarea value={details} onChange={(x) => setDetails(x.target.value)} maxLength={1500} rows={4} className={inputCls}
                      placeholder={goal === "offer" ? "e.g. 20% off all treatments until Sunday" : goal === "event" ? "e.g. late-night opening on Friday 12th from 6pm" : "e.g. we've hired a new stylist and opened on Sundays"} />
                  </Field>
                </div>
              )}

              {(e.id === "ivy" || e.id === "rex" || e.id === "mae") && (
                <div className="mt-4"><Field label="Tone"><Segmented options={TONES} value={tone} onChange={setTone} e={e} /></Field></div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={work} disabled={!ready || busy}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow-[0_8px_22px_-8px_var(--c)] transition hover:brightness-105 active:scale-[.98] disabled:opacity-50"
                  style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})`, ["--c" as string]: e.colors.rim }}>
                  <Sparkles className={cn("size-4", busy && "animate-spin")} />{busy ? "Working on it…" : result ? "Try another version" : ACTION[e.id]}
                </button>
                {!props.canEdit && <span className="text-[13px] text-ink-3">You have view-only access to this workspace.</span>}
              </div>
            </div>
          )}

          {result && (
            <div className="animate-fade-up space-y-3">
              {!result.live && (
                <p className="rounded-xl bg-soft px-3.5 py-2 text-[13px] text-ink-3">
                  {result.fallback ? "My AI was busy, so this is a template draft." : "This is a template draft."} Read it through and change anything before you use it.
                </p>
              )}
              {result.r.employee === "ivy" && <IvyOut key={result.run} e={e} data={result.r.data} to={usingList ? props.leads.find((l) => l.id === leadId)?.email : undefined} />}
              {result.r.employee === "rex" && <RexOut key={result.run} e={e} data={result.r.data} reviewId={usingList ? reviewId : undefined} canEdit={props.canEdit} />}
              {result.r.employee === "juno" && <JunoOut key={result.run} data={result.r.data} />}
              {result.r.employee === "ollie" && <OllieOut key={result.run} e={e} data={result.r.data} siteId={siteId} canEdit={props.canEdit} />}
              {result.r.employee === "mae" && <MaeOut key={result.run} e={e} data={result.r.data} />}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ inputs */

const inputCls = "w-full rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3/70 focus:border-accent focus:ring-4 focus:ring-accent/10";
const PLATFORM_BG: Record<Platform, string> = {
  instagram: "linear-gradient(135deg,#f58529,#dd2a7b 55%,#8134af)",
  facebook: "#1877f2",
  linkedin: "#0a66c2",
};

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[13.5px] font-semibold">{label}</p>
      {hint && <p className="text-[12.5px] text-ink-3">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Segmented<T extends string | number>({ options, value, onChange, e }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; e: Employee }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full bg-soft p-1" role="radiogroup">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn("rounded-full px-3.5 py-1.5 text-[13.5px] transition", value === o.value ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}
          style={value === o.value ? { color: e.colors.face } : undefined}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SitePicker({ sites, siteId, setSiteId }: { sites: Site[]; siteId: string; setSiteId: (v: string) => void }) {
  if (sites.length === 1) return <p className="text-[13.5px] text-ink-3">Working on <span className="font-semibold text-ink">{sites[0].name}</span></p>;
  return (
    <label className="block">
      <span className="text-[13.5px] font-semibold">Which website?</span>
      <select value={siteId} onChange={(x) => setSiteId(x.target.value)} className={cn(inputCls, "mt-2")}>
        {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
  );
}

function PickOrPaste({ e, mode, setMode, hasList, listLabel, pasteLabel, children }: {
  e: Employee; mode: "list" | "paste"; setMode: (m: "list" | "paste") => void; hasList: boolean; listLabel: string; pasteLabel: string; children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-4">
        <Segmented e={e} value={mode} onChange={setMode} options={[{ value: "list" as const, label: listLabel }, { value: "paste" as const, label: pasteLabel }]} />
      </div>
      {mode === "list" && !hasList
        ? <p className="rounded-xl bg-soft px-4 py-6 text-center text-[14px] text-ink-3">Nothing here yet. When people use the forms on your websites, they&apos;ll show up here. You can paste one in the meantime.</p>
        : children}
    </div>
  );
}

function Choice({ e, on, onClick, children }: { e: Employee; on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("block w-full rounded-2xl px-4 py-3 text-start ring-1 transition", on ? "ring-2" : "ring-line hover:bg-soft")}
      style={on ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}` } : undefined}>
      {children}
    </button>
  );
}

function Paste({ e, sites, siteId, setSiteId, name, setName, message, setMessage, who, placeholder }: {
  e: Employee; sites: Site[]; siteId: string; setSiteId: (v: string) => void; name: string; setName: (v: string) => void;
  message: string; setMessage: (v: string) => void; who: string; placeholder: string;
}) {
  return (
    <div className="space-y-3" data-employee={e.id}>
      <SitePicker sites={sites} siteId={siteId} setSiteId={setSiteId} />
      <input value={name} onChange={(x) => setName(x.target.value)} maxLength={120} placeholder={who} aria-label={who} className={inputCls} />
      <textarea value={message} onChange={(x) => setMessage(x.target.value)} maxLength={4000} rows={5} placeholder={placeholder} aria-label={placeholder} className={inputCls} />
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return <span className="inline-flex shrink-0" aria-label={`${n} stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3.5", i <= n ? "fill-amber-400 text-amber-400" : "text-ink-3/30")} />)}</span>;
}

/* ------------------------------------------------------------ results */

function Copy({ text, label = "Copy", e }: { text: string; label?: string; e?: Employee }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked */ } }}
      className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line transition hover:bg-soft"
      style={done && e ? { color: e.colors.face } : undefined}>
      {done ? <Check className="size-3.5" /> : <ClipboardCopy className="size-3.5" />}{done ? "Copied" : label}
    </button>
  );
}

function OutCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line", className)}>{children}</div>;
}

function mailto(to: string | undefined, subject: string, body: string) {
  return `mailto:${to ? encodeURIComponent(to) : ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function IvyOut({ e, data, to }: { e: Employee; data: IvyResult; to?: string }) {
  const [subject, setSubject] = useState(data.subject);
  const [body, setBody] = useState(data.body);
  return (
    <OutCard>
      <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Subject</label>
      <input value={subject} onChange={(x) => setSubject(x.target.value)} className={cn(inputCls, "mt-1.5 font-semibold")} />
      <label className="mt-4 block text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Reply</label>
      <textarea value={body} onChange={(x) => setBody(x.target.value)} rows={Math.min(18, body.split("\n").length + 2)} className={cn(inputCls, "mt-1.5 leading-relaxed")} />
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={mailto(to, subject, body)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
          <Mail className="size-3.5" />{to ? `Open email to ${to}` : "Open in my email"}
        </a>
        <Copy text={body} label="Copy reply" e={e} />
      </div>
    </OutCard>
  );
}

function RexOut({ e, data, reviewId, canEdit }: { e: Employee; data: RexResult; reviewId?: string; canEdit: boolean }) {
  const [reply, setReply] = useState(data.reply);
  const [state, setState] = useState<"idle" | "saving" | "done" | string>("idle");
  return (
    <OutCard>
      <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Your reply</label>
      <textarea value={reply} onChange={(x) => setReply(x.target.value)} rows={5} className={cn(inputCls, "mt-1.5 leading-relaxed")} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {reviewId && canEdit && (
          <button type="button" disabled={state === "saving" || state === "done" || !reply.trim()}
            onClick={async () => { setState("saving"); const r = await replyToReview(reviewId, reply); setState(r.ok ? "done" : r.error); }}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold text-white disabled:opacity-60" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
            {state === "done" ? <Check className="size-3.5" /> : <Send className="size-3.5" />}{state === "done" ? "Posted" : state === "saving" ? "Posting…" : "Post reply on my website"}
          </button>
        )}
        <Copy text={reply} label="Copy reply" e={e} />
      </div>
      {state === "done" && <p className="mt-3 text-[13px] text-ink-3">Posted. It shows under the review on your website whenever the review is published.</p>}
      {state !== "idle" && state !== "saving" && state !== "done" && <p className="mt-3 text-[13px] text-red-700">{state}</p>}
      {!reviewId && <p className="mt-3 text-[13px] text-ink-3">Paste this reply wherever the review was left.</p>}
    </OutCard>
  );
}

function JunoOut({ data }: { data: JunoResult }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.posts.map((p, i) => {
        const full = `${p.text}${p.hashtags.length ? `\n\n${p.hashtags.map((h) => `#${h}`).join(" ")}` : ""}`;
        return (
          <OutCard key={i} className="flex flex-col">
            <span className="inline-flex w-fit rounded-full px-2.5 py-0.5 text-[12px] font-semibold text-white" style={{ background: PLATFORM_BG[p.platform] }}>{PLATFORMS.find((x) => x.value === p.platform)?.label}</span>
            <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed">{p.text}</p>
            {p.hashtags.length > 0 && <p className="mt-2 text-[13.5px] font-medium text-[#1877f2]">{p.hashtags.map((h) => `#${h}`).join(" ")}</p>}
            {p.photo && <p className="mt-3 rounded-xl bg-soft px-3 py-2 text-[12.5px] text-ink-2"><span className="font-semibold">Photo idea: </span>{p.photo}</p>}
            <div className="mt-auto pt-4"><Copy text={full} label="Copy post" /></div>
          </OutCard>
        );
      })}
    </div>
  );
}

function OllieOut({ e, data, siteId, canEdit }: { e: Employee; data: OllieResult; siteId: string; canEdit: boolean }) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(data.pages.map((p) => p.pageId)));
  const [state, setState] = useState<"idle" | "saving" | "done" | string>("idle");
  const score = data.checks.filter((c) => c.ok).length;
  return (
    <div className="space-y-3">
      <OutCard>
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative flex size-20 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(${e.colors.rim} ${(score / data.checks.length) * 360}deg, var(--color-line, #e5e7eb) 0)` }}>
            <div className="flex size-16 flex-col items-center justify-center rounded-full bg-panel">
              <span className="text-[20px] font-semibold leading-none">{score}/{data.checks.length}</span>
              <span className="text-[10.5px] text-ink-3">today</span>
            </div>
          </div>
          <ul className="grid flex-1 gap-1.5 sm:grid-cols-2">
            {data.checks.map((c) => (
              <li key={c.label} className="flex gap-2 text-[13.5px]">
                {c.ok ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 size-4 shrink-0 text-red-500" />}
                <span className={c.ok ? "text-ink-2" : "font-medium"}>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </OutCard>
      {data.pages.map((p) => {
        const on = picked.has(p.pageId);
        return (
          <OutCard key={p.pageId}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={on} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(p.pageId)) n.delete(p.pageId); else n.add(p.pageId); return n; })}
                className="mt-1 size-4 shrink-0" style={{ accentColor: e.colors.rim }} />
              <span className="min-w-0 flex-1">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">{p.page}</span>
                <span className="mt-1.5 block rounded-xl bg-soft p-3.5">
                  <span className="block truncate text-[17px] leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{p.title}</span>
                  <span className="mt-1 block text-[13.5px] leading-snug text-ink-2">{p.description}</span>
                </span>
                <span className="mt-2 block text-[12.5px] text-ink-3"><span className="font-semibold">Before: </span>{p.oldTitle || "No title"} · {p.oldDescription || "No description"}</span>
              </span>
            </label>
          </OutCard>
        );
      })}
      {data.tips.length > 0 && (
        <OutCard>
          <p className="text-[13.5px] font-semibold">Ollie&apos;s tips</p>
          <ul className="mt-2 space-y-1.5">{data.tips.map((t) => <li key={t} className="flex gap-2 text-[13.5px] text-ink-2"><Sparkles className="mt-0.5 size-3.5 shrink-0" style={{ color: e.colors.rim }} />{t}</li>)}</ul>
        </OutCard>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!picked.size || state === "saving" || state === "done"}
            onClick={async () => {
              setState("saving");
              const r = await applySeoChanges(siteId, data.pages.filter((p) => picked.has(p.pageId)).map(({ pageId, title, description }) => ({ pageId, title, description })));
              setState(r.ok ? "done" : r.error);
            }}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-semibold text-white disabled:opacity-60" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
            {state === "done" ? <Check className="size-4" /> : <Sparkles className="size-4" />}
            {state === "done" ? "Saved to your website" : state === "saving" ? "Saving…" : picked.size === 1 ? "Apply 1 page to my website" : `Apply ${picked.size} pages to my website`}
          </button>
          {state === "done" && <span className="text-[13.5px] text-ink-2">Saved in your draft. <Link href={`/editor/${siteId}`} className="font-semibold text-accent hover:underline">Open the editor</Link> and publish to make it live.</span>}
          {state !== "idle" && state !== "saving" && state !== "done" && <span className="text-[13px] text-red-700">{state}</span>}
        </div>
      )}
    </div>
  );
}

function MaeOut({ e, data }: { e: Employee; data: MaeResult }) {
  const [subject, setSubject] = useState(data.subjects[0] ?? "");
  const [body, setBody] = useState(data.body);
  return (
    <OutCard>
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Pick a subject line</p>
      <div className="mt-2 space-y-1.5">
        {data.subjects.map((s) => (
          <button key={s} type="button" onClick={() => setSubject(s)} aria-pressed={subject === s}
            className={cn("flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-start text-[14.5px] ring-1 transition", subject === s ? "font-semibold" : "ring-line hover:bg-soft")}
            style={subject === s ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}`, color: e.colors.face } : undefined}>
            {subject === s ? <Check className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}{s}
          </button>
        ))}
      </div>
      {data.preview && <p className="mt-3 text-[13px] text-ink-3"><span className="font-semibold">Preview text: </span>{data.preview}</p>}
      <label className="mt-4 block text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Email</label>
      <textarea value={body} onChange={(x) => setBody(x.target.value)} rows={Math.min(20, body.split("\n").length + 2)} className={cn(inputCls, "mt-1.5 leading-relaxed")} />
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={mailto(undefined, subject, body)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
          <Mail className="size-3.5" />Open in my email
        </a>
        <Copy text={`${subject}\n\n${body}`} label="Copy email" e={e} />
        <Copy text={subject} label="Copy subject" e={e} />
      </div>
    </OutCard>
  );
}

