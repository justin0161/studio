"use client";

// The pieces every AI employee's desk shares: inputs, and the viewers for what each employee writes.
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Check, CheckCheck, ClipboardCopy, ExternalLink, Lightbulb, Mail, MessageSquare, Minus, Send, Sparkles, Star, Trophy, UserRound, X } from "lucide-react";
import { PLATFORMS, type CompetitorsResult, type ReceptionResult, type Employee, type EnquiryResult, type SocialResult, type EmailResult, type SeoResult, type Platform, type ReviewResult } from "@/lib/employees/roster";
import { replyToReview } from "@/app/actions/app-data";
import { applySeoChanges, setWorkStatus } from "@/app/actions/employees";
import { cn } from "@/lib/utils";
import { leadLine } from "@/lib/employees/reception";
import { EmployeeAvatar } from "./EmployeeAvatar";

export const inputCls = "w-full rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3/70 focus:border-accent focus:ring-4 focus:ring-accent/10";
export const PLATFORM_BG: Record<Platform, string> = {
  instagram: "linear-gradient(135deg,#f58529,#dd2a7b 55%,#8134af)",
  facebook: "#1877f2",
  linkedin: "#0a66c2",
};

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[13.5px] font-semibold">{label}</p>
      {hint && <p className="text-[12.5px] text-ink-3">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, e }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; e: Employee }) {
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

export function Stars({ n }: { n: number }) {
  return <span className="inline-flex shrink-0" aria-label={`${n} stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3.5", i <= n ? "fill-amber-400 text-amber-400" : "text-ink-3/30")} />)}</span>;
}

/* ------------------------------------------------------------ results */

export function Copy({ text, label = "Copy", e }: { text: string; label?: string; e?: Employee }) {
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

export function OutCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line", className)}>{children}</div>;
}

function mailto(to: string | undefined, subject: string, body: string) {
  return `mailto:${to ? encodeURIComponent(to) : ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function EnquiryOut({ e, data, to, workId, canEdit = true }: { e: Employee; data: EnquiryResult; to?: string; workId?: string | null; canEdit?: boolean }) {
  const [sent, setSent] = useState(false);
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
        {workId && canEdit && (
          <button type="button" disabled={sent} onClick={async () => { const r = await setWorkStatus(workId, "done"); if (r.ok) setSent(true); }}
            className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line transition hover:bg-soft disabled:opacity-70">
            <CheckCheck className="size-3.5" />{sent ? "Marked as sent" : "Mark as sent"}
          </button>
        )}
      </div>
    </OutCard>
  );
}

export function ReviewOut({ e, data, reviewId, canEdit, workId }: { e: Employee; data: ReviewResult; reviewId?: string; canEdit: boolean; workId?: string | null }) {
  const [reply, setReply] = useState(data.reply);
  const [state, setState] = useState<"idle" | "saving" | "done" | string>("idle");
  return (
    <OutCard>
      <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Your reply</label>
      <textarea value={reply} onChange={(x) => setReply(x.target.value)} rows={5} className={cn(inputCls, "mt-1.5 leading-relaxed")} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {reviewId && canEdit && (
          <button type="button" disabled={state === "saving" || state === "done" || !reply.trim()}
            onClick={async () => { setState("saving"); const r = await replyToReview(reviewId, reply); if (r.ok && workId) await setWorkStatus(workId, "done"); setState(r.ok ? "done" : r.error); }}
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

export function SocialOut({ data }: { data: SocialResult }) {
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

export function SeoOut({ e, data, siteId, canEdit, workId }: { e: Employee; data: SeoResult; siteId: string; canEdit: boolean; workId?: string | null }) {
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
          <p className="text-[13.5px] font-semibold">Dex&apos;s tips</p>
          <ul className="mt-2 space-y-1.5">{data.tips.map((t) => <li key={t} className="flex gap-2 text-[13.5px] text-ink-2"><Sparkles className="mt-0.5 size-3.5 shrink-0" style={{ color: e.colors.rim }} />{t}</li>)}</ul>
        </OutCard>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!picked.size || state === "saving" || state === "done"}
            onClick={async () => {
              setState("saving");
              const r = await applySeoChanges(siteId, data.pages.filter((p) => picked.has(p.pageId)).map(({ pageId, title, description }) => ({ pageId, title, description })), workId ?? undefined);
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

export function EmailOut({ e, data }: { e: Employee; data: EmailResult }) {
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


export function CompetitorsOut({ e, data }: { e: Employee; data: CompetitorsResult }) {
  const text = [
    ...data.competitors.map((c) => `${c.name} (${c.url})\n${c.summary}\nStrengths: ${c.strengths.join("; ")}\nGaps: ${c.gaps.join("; ")}`),
    `Where you can stand out:\n${data.standOut.map((x) => `- ${x}`).join("\n")}`,
    `Ideas for this week:\n${data.ideas.map((x) => `- ${x}`).join("\n")}`,
  ].join("\n\n");
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        {data.competitors.map((c) => (
          <OutCard key={c.url} className="flex flex-col">
            <p className="truncate text-[15.5px] font-semibold">{c.name}</p>
            <a href={c.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 truncate text-[12.5px] text-ink-3 hover:text-ink">
              <span className="truncate">{c.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span><ExternalLink className="size-3 shrink-0" />
            </a>
            {c.summary && <p className="mt-2 text-[13.5px] leading-snug text-ink-2">{c.summary}</p>}
            {c.strengths.length > 0 && <ul className="mt-3 space-y-1">{c.strengths.map((x) => <li key={x} className="flex gap-1.5 text-[13px] text-ink-2"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />{x}</li>)}</ul>}
            {c.gaps.length > 0 && <ul className="mt-2 space-y-1">{c.gaps.map((x) => <li key={x} className="flex gap-1.5 text-[13px] text-ink-3"><Minus className="mt-0.5 size-3.5 shrink-0 text-red-400" />{x}</li>)}</ul>}
          </OutCard>
        ))}
      </div>
      <OutCard>
        <p className="flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: e.colors.face }}><Trophy className="size-4" />Where you can stand out</p>
        <ul className="mt-2 space-y-1.5">{data.standOut.map((x) => <li key={x} className="text-[14px] leading-snug text-ink-2">{x}</li>)}</ul>
        <p className="mt-4 flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: e.colors.face }}><Lightbulb className="size-4" />Ideas for this week</p>
        <ul className="mt-2 space-y-1.5">{data.ideas.map((x) => <li key={x} className="flex gap-2 text-[14px] leading-snug text-ink-2"><span className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: e.colors.rim }} />{x}</li>)}</ul>
        <div className="mt-4"><Copy text={text} label="Copy the report" e={e} /></div>
      </OutCard>
    </div>
  );
}

/** Dot's text back: an editable message bubble, the lead card and the one-tap approval. Nothing is sent from here. */
export function ReceptionOut({ e, data, workId, canEdit = true }: { e: Employee; data: ReceptionResult; workId?: string | null; canEdit?: boolean }) {
  const [reply, setReply] = useState(data.reply);
  const [approved, setApproved] = useState(false);
  const texts = Math.max(1, Math.ceil(reply.length / 160));
  const l = data.lead;
  const rows: [string, string][] = [["Name", l.name], ["Postcode", l.postcode], ["Needs", l.need], ["Wants", l.when]];
  const approve = async () => {
    try { await navigator.clipboard.writeText(reply); } catch { /* clipboard blocked */ }
    if (workId && canEdit) await setWorkStatus(workId, "done");
    setApproved(true);
  };
  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      <OutCard>
        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3"><MessageSquare className="size-3.5" />Text back</p>
        <div className="mt-3 rounded-[20px] bg-soft p-3">
          <textarea value={reply} onChange={(x) => { setReply(x.target.value); setApproved(false); }} rows={Math.min(8, Math.ceil(reply.length / 48) + 1)} aria-label="Text back"
            className="ml-auto block w-[92%] resize-none rounded-[18px] rounded-br-md px-3.5 py-2.5 text-[14.5px] leading-snug text-white outline-none focus:ring-4"
            style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }} />
          <p className="mt-1.5 text-right text-[11.5px] text-ink-3">{texts === 1 ? `${reply.length} characters, 1 text` : `${reply.length} characters, ${texts} texts`}</p>
        </div>
        {(data.urgent || data.faq) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.urgent && <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-semibold text-red-700 ring-1 ring-red-200"><AlertTriangle className="size-3" />Urgent</span>}
            {data.faq && <span className="rounded-full bg-soft px-2.5 py-1 text-[12px] font-semibold text-ink-2">{`Simple question: ${data.faq}`}</span>}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={approve} disabled={!reply.trim()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold text-white disabled:opacity-60" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
            {approved ? <CheckCheck className="size-3.5" /> : <Check className="size-3.5" />}{approved ? "Approved and copied" : "Approve and copy"}
          </button>
          <a href={`sms:?&body=${encodeURIComponent(reply)}`} className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line transition hover:bg-soft">
            <Send className="size-3.5" />Open in my messages
          </a>
        </div>
        <p className="mt-2.5 text-[12px] leading-snug text-ink-3">Nothing goes to the customer until you send it. Once a phone line is connected, approving will send it for you.</p>
      </OutCard>
      <OutCard>
        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3"><UserRound className="size-3.5" />Lead summary</p>
        {leadLine(l) ? <p translate="no" className="mt-2 text-[15px] font-semibold leading-snug" style={{ color: e.colors.face }}>{leadLine(l)}</p> : <p className="mt-2 text-[15px] font-semibold leading-snug" style={{ color: e.colors.face }}>Not enough to go on yet</p>}
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-3">{k}</dt>
              <dd className={cn("min-w-0 truncate", v ? "font-medium" : "text-ink-3/80")} translate={v ? "no" : undefined}>{v || "Asking"}</dd>
            </div>
          ))}
        </dl>
        {data.handoff ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200/70">
            <EmployeeAvatar id="bruno" className="size-9" still />
            <p className="text-[13px] leading-snug text-amber-950"><span className="font-semibold">Ready for Bruno to book in.</span> Pick a time with them, then add it to your calendar.</p>
          </div>
        ) : data.missing.length > 0 ? (
          <p className="mt-4 text-[13px] leading-snug text-ink-3">{data.missing.length === 1 ? "Dot has asked for the last detail. Once they reply, it's ready to book." : "Dot has asked for the details still missing. Once they reply, it's ready to book."}</p>
        ) : null}
      </OutCard>
    </div>
  );
}
