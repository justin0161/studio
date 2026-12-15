"use client";

// Penny's emails: one email or a whole series, each with subject lines to pick from, an inbox
// preview, the email as people will see it, and a quick spam check. Nothing is sent from here:
// the owner pastes it into their own email tool.
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, Check, Code2, Inbox, Lightbulb, Mail, MailCheck } from "lucide-react";
import { Copy, OutCard, inputCls } from "@/components/employees/Results";
import { EMAIL_LIMITS, SEND_TIP, SERIES_TRIGGER, emailChecks, emailHtml, emailText, stepsOf, words } from "@/lib/employees/email";
import { EMAIL_GOALS, type EmailResult, type EmailStep, type Employee } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

type Draft = EmailStep & { subject: string };

function Count({ n, max }: { n: number; max: number }) {
  return <span className={cn("shrink-0 text-[11.5px] tabular-nums", n > max ? "font-semibold text-amber-700" : "text-ink-3")}>{n} / {max}</span>;
}

const mailto = (subject: string, body: string) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const dayText = (day: number, i: number) => (i === 0 && day === 0 ? "Straight away" : day === 1 ? "After 1 day" : `After ${day} days`);

/** The email as people see it: paragraphs, with "Label: https://…" lines shown as a button. */
function Rendered({ body, from, color }: { body: string; from: string; color: string }) {
  return (
    <div className="theme-light rounded-2xl bg-[#f4f4f5] p-3 text-[#27272a] sm:p-4">
      <div className="rounded-xl bg-white px-5 py-5 text-[14.5px] leading-relaxed shadow-sm">
        <p className="mb-3 text-[16px] font-semibold text-[#18181b]">{from}</p>
        {body.trim().split(/\n{2,}/).map((p, i) => {
          const btn = p.trim().match(/^([^\n:]{1,40}):\s*(https?:\/\/\S+)$/);
          if (btn) return <p key={i} className="my-5"><span className="inline-block rounded-full px-5 py-2.5 text-[14px] font-semibold text-white" style={{ background: color }}>{btn[1]}</span></p>;
          return <p key={i} className="mb-3 whitespace-pre-line break-words">{p}</p>;
        })}
      </div>
    </div>
  );
}

export function EmailOut({ e, data }: { e: Employee; data: EmailResult }) {
  const from = data.from || "Your business";
  const [steps, setSteps] = useState<Draft[]>(() => stepsOf(data).map((s) => ({ ...s, subject: s.subjects[0] ?? "" })));
  const [at, setAt] = useState(0);
  const [html, setHtml] = useState(false);
  const cur = steps[at];
  const set = (patch: Partial<Draft>) => setSteps((v) => v.map((s, i) => (i === at ? { ...s, ...patch } : s)));
  const checks = useMemo(() => emailChecks(cur.subject, cur.preview, cur.body), [cur.subject, cur.preview, cur.body]);
  const passed = checks.filter((c) => c.ok).length;
  const goal = data.goal ?? "newsletter";
  const label = EMAIL_GOALS.find((g) => g.value === goal)?.label ?? "Email";
  const series = steps.length > 1;
  const code = emailHtml({ subject: cur.subject, preview: cur.preview, body: cur.body }, { name: from, color: e.colors.rim });
  const everything = emailText({ ...data, series: steps.map((s) => ({ ...s, subjects: [s.subject, ...s.subjects.filter((x) => x !== s.subject)] })) });

  return (
    <div className="space-y-3">
      {series && (
        <OutCard>
          <div className="flex flex-wrap items-center gap-2">
            <CalendarClock className="size-4" style={{ color: e.colors.rim }} />
            <p className="text-[14.5px] font-semibold">{`${label}: ${steps.length} emails that send themselves`}</p>
          </div>
          {SERIES_TRIGGER[goal] && <p className="mt-1 text-[13px] text-ink-3">{SERIES_TRIGGER[goal]}</p>}
          <ol className="mt-4 grid gap-2 sm:grid-cols-3" role="tablist" aria-label="Emails in this series">
            {steps.map((s, i) => (
              <li key={i}>
                <button type="button" role="tab" aria-selected={at === i} onClick={() => setAt(i)}
                  className={cn("flex w-full items-start gap-3 rounded-2xl px-3.5 py-3 text-start ring-1 transition", at === i ? "" : "ring-line hover:bg-soft")}
                  style={at === i ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}` } : undefined}>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">{dayText(s.day, i)}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[13.5px] font-medium">{s.subject}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </OutCard>
      )}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <OutCard>
          {series && <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em]" style={{ color: e.colors.face }}>{`Email ${at + 1} of ${steps.length}`}</p>}
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Pick a subject line</p>
          <div className="mt-2 space-y-1.5">
            {cur.subjects.map((s) => (
              <button key={s} type="button" onClick={() => set({ subject: s })} aria-pressed={cur.subject === s}
                className={cn("flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-start text-[14.5px] ring-1 transition", cur.subject === s ? "font-semibold" : "ring-line hover:bg-soft")}
                style={cur.subject === s ? { background: e.colors.soft, boxShadow: `inset 0 0 0 2px ${e.colors.rim}`, color: e.colors.face } : undefined}>
                {cur.subject === s ? <Check className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}<span className="min-w-0 flex-1">{s}</span><Count n={s.length} max={EMAIL_LIMITS.subject} />
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-1 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-2">Subject line<Count n={cur.subject.length} max={EMAIL_LIMITS.subject} /></span>
            <input value={cur.subject} onChange={(x) => set({ subject: x.target.value })} maxLength={150} className={cn(inputCls, "font-semibold")} />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-2">Preview text<Count n={cur.preview.length} max={EMAIL_LIMITS.preview} /></span>
            <input value={cur.preview} onChange={(x) => set({ preview: x.target.value })} maxLength={200} className={inputCls} />
            <span className="mt-1 block text-[12px] text-ink-3">The grey line people see after the subject in their inbox.</span>
          </label>
          <label className="mt-3 block">
            <span className="mb-1 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-2">Email<span className="text-[11.5px] font-normal tabular-nums text-ink-3">{`${words(cur.body)} words`}</span></span>
            <textarea value={cur.body} onChange={(x) => set({ body: x.target.value })} rows={Math.min(18, cur.body.split("\n").length + 2)} className={cn(inputCls, "leading-relaxed")} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={mailto(cur.subject, cur.body)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold text-white" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
              <Mail className="size-3.5" />Open in my email
            </a>
            <Copy text={`${cur.subject}\n\n${cur.body}`} label="Copy email" e={e} />
            <Copy text={cur.subject} label="Copy subject" e={e} />
            <Copy text={code} label="Copy as HTML" e={e} />
            {series && <Copy text={everything} label="Copy all emails" e={e} />}
          </div>
        </OutCard>

        <div className="space-y-3">
          <OutCard>
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3"><Inbox className="size-3.5" />In their inbox</p>
            <div className="theme-light mt-3 flex gap-3 rounded-2xl bg-white p-3.5 text-[#18181b] ring-1 ring-black/10">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold text-white" style={{ background: e.colors.rim }}>{from.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><span className="truncate text-[14px] font-semibold">{from}</span><span className="shrink-0 text-[11.5px] text-[#71717a]">9:41</span></span>
                <span className="block truncate text-[13.5px] font-semibold">{cur.subject || "Your subject line"}</span>
                <span className="block truncate text-[13px] text-[#71717a]">{cur.preview}</span>
              </span>
            </div>
          </OutCard>
          <OutCard>
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3"><MailCheck className="size-3.5" />When they open it</p>
              <button type="button" onClick={() => setHtml((v) => !v)} aria-pressed={html} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink-2 ring-1 ring-line transition hover:bg-soft"><Code2 className="size-3.5" />{html ? "Show the email" : "Show the HTML"}</button>
            </div>
            <div className="mt-3">
              {html
                ? <pre className="max-h-[420px] overflow-auto rounded-xl bg-soft p-3 text-[11.5px] leading-relaxed"><code>{code}</code></pre>
                : <Rendered body={cur.body} from={from} color={e.colors.rim} />}
            </div>
          </OutCard>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OutCard>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-semibold">Penny&apos;s spam check</p>
            <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold" style={{ background: e.colors.soft, color: e.colors.face }}>{`${passed} of ${checks.length} look good`}</span>
          </div>
          <ul className="mt-3 space-y-2">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-2.5 text-[13.5px]">
                {c.ok ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />}
                <span><span className={cn(c.ok ? "text-ink-2" : "font-semibold")}>{c.label}</span>{!c.ok && <span className="block text-[12.5px] text-ink-3">{c.tip}</span>}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-ink-3">These are common things that send emails to spam. Passing them doesn&apos;t guarantee the inbox.</p>
        </OutCard>
        <OutCard>
          <p className="flex items-center gap-2 text-[14.5px] font-semibold"><Lightbulb className="size-4" style={{ color: e.colors.rim }} />Before you send</p>
          <ul className="mt-3 space-y-2 text-[13.5px] text-ink-2">
            <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: e.colors.rim }} />{SEND_TIP[goal]}</li>
            <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: e.colors.rim }} />Only email people who said yes to hearing from you.</li>
            <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: e.colors.rim }} />{series ? "Set up each email in your email tool as an automation, with the wait times above." : "Send yourself a test first and check it on your phone."}</li>
          </ul>
          <p className="mt-4 rounded-xl bg-soft px-3 py-2.5 text-[12.5px] text-ink-2">Penny doesn&apos;t send emails yet. Paste them into the email tool you use, like Mailchimp or Gmail. Your email tool adds the unsubscribe link.</p>
        </OutCard>
      </div>
    </div>
  );
}
