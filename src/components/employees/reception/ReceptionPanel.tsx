"use client";

// Dot's desk: try a missed call or a customer's text, set her hours and rules, and see what she'll
// connect to. Nothing here sends anything to a customer: Dot drafts, the owner approves.
import { BRAIN_ON } from "@/lib/features";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BellRing, CalendarDays, Check, Clock, Inbox, MessageCircle, MessagesSquare, PhoneCall, PhoneMissed, PhoneOff, ShieldCheck, Sparkles, UserCheck, Voicemail } from "lucide-react";
import { Field, inputCls, Segmented } from "@/components/employees/Results";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { Employee } from "@/lib/employees/roster";
import { CALENDARS, CHANNELS, DAYS, QUESTION_MAX, TEMPLATE_MAX, fillTemplate, hoursText, isOpenAt, type ReceptionSettings } from "@/lib/employees/reception";
import { saveReception } from "@/app/actions/reception";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  "Hi, my boiler's stopped working and we've got no hot water. Can someone come Thursday morning? I'm in SW19. Sarah Jenkins",
  "Hello, are you open on Saturdays? And is there parking nearby?",
  "Hi, how much do you charge? Looking to book something next week.",
];
const noop = () => () => {};
const CHANNEL_ICON: Record<string, ReactNode> = {
  textback: <PhoneMissed />, sms: <MessageCircle />, whatsapp: <MessagesSquare />, voice: <Voicemail />, spam: <ShieldCheck />,
};

export function ReceptionPanel({ e, siteId, business, initial, busy, canEdit, run, go }: {
  e: Employee; siteId: string; business: string; initial: ReceptionSettings; busy: boolean; canEdit: boolean;
  run: (b: Record<string, unknown>) => void; go: (p: { busy: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) => ReactNode;
}) {
  const [kind, setKind] = useState<"call" | "text">("text");
  const [message, setMessage] = useState("");
  // "Open now" in the owner's own time, worked out in their browser (unknown while the page is built on the server).
  const open = useSyncExternalStore(noop, () => isOpenAt(initial, new Date()), () => null);
  const [choice, setChoice] = useState<boolean | null>(null);
  const afterHours = choice ?? open === false;

  return (
    <div className="space-y-4">
      {/* Where Dot is up to, honestly */}
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        {open !== null && (
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1", open ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-soft text-ink-2 ring-line")}>
            <span className={cn("size-2 rounded-full", open ? "bg-emerald-500" : "bg-ink-3/60")} />{open ? "Open now" : "Closed now"}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 font-semibold text-ink-2 ring-1 ring-line"><PhoneOff className="size-3.5" />Phone line not connected yet</span>
        <span className="text-ink-3">{hoursText(initial)}</span>
      </div>

      {/* Try it */}
      <Panel className="p-5">
        <p className="text-[16px] font-semibold">Try Dot with a customer</p>
        <p className="mt-0.5 text-[13.5px] text-ink-3">See exactly what she&apos;d send. You approve every reply before it goes anywhere.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Segmented e={e} value={kind} onChange={setKind} options={[{ value: "text", label: "A customer texts" }, { value: "call", label: "I miss a call" }]} />
          <Segmented e={e} value={afterHours ? "after" : "work"} onChange={(v) => setChoice(v === "after")} options={[{ value: "work", label: "During work hours" }, { value: "after", label: "Out of hours" }]} />
        </div>
        {kind === "text" ? (
          <div className="mt-4">
            <Field label="What the customer sent" hint="Paste a real message, or try one of these.">
              <textarea value={message} onChange={(x) => setMessage(x.target.value)} maxLength={1600} rows={3} className={inputCls} aria-label="What the customer sent" placeholder="e.g. Hi, can you fit me in on Friday? I'm in M1." />
            </Field>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EXAMPLES.map((x, i) => (
                <button key={x} type="button" onClick={() => setMessage(x)} className="rounded-full bg-soft px-3 py-1 text-[12.5px] text-ink-2 transition hover:bg-line">
                  {["Boiler emergency", "Opening times and parking", "A price question"][i]}
                </button>
              ))}
            </div>
            {go({ busy, disabled: !message.trim() || !canEdit, onClick: () => run({ message, afterHours }), children: "Draft the text back" })}
          </div>
        ) : (
          <div className="mt-4">
            <div className="rounded-2xl bg-soft p-4">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2"><PhoneMissed className="size-4" style={{ color: e.colors.rim }} />{afterHours ? "A missed call, out of hours" : "A missed call, during work hours"}</p>
              <p className="mt-2 text-[14px] leading-snug text-ink-2">{fillTemplate(afterHours ? initial.afterHours : initial.inHours, business)}</p>
            </div>
            {go({ busy, disabled: !canEdit, onClick: () => run({ message: "", afterHours }), children: "Draft the text-back" })}
          </div>
        )}
      </Panel>

      <HowItWorks e={e} />
      <Rules e={e} siteId={siteId} business={business} initial={initial} canEdit={canEdit} />
      <Connections e={e} />
    </div>
  );
}

/** What Dot does, for owners who haven't got the AI team yet. */
export function ReceptionPreview({ e }: { e: Employee }) {
  return <div className="space-y-4"><HowItWorks e={e} /><Connections e={e} /></div>;
}

/* ------------------------------------------------------------ how Dot works */

function HowItWorks({ e }: { e: Employee }) {
  const steps: { icon: ReactNode; title: string; text: string }[] = [
    { icon: <BellRing />, title: "Catches it", text: "A missed call or a new text comes in, day or night." },
    { icon: <Sparkles />, title: "Drafts a reply", text: BRAIN_ON ? "Using your website and business brain, in your tone." : "Using your website, in your tone." },
    { icon: <UserCheck />, title: "Asks the right questions", text: "Their name, postcode and what they need, two or three at most." },
    { icon: <CalendarDays />, title: "Hands it to Bruno", text: "A one-line lead summary, ready for a time to be booked." },
  ];
  return (
    <Panel className="p-5">
      <p className="text-[16px] font-semibold">How Dot works</p>
      <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-soft/70 p-3.5">
            <span className="flex size-9 items-center justify-center rounded-xl text-white [&>svg]:size-4.5" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>{s.icon}</span>
            <p className="mt-2.5 text-[14px] font-semibold"><span className="text-ink-3">{i + 1}.</span> {s.title}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-3">{s.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-ink-3"><Inbox className="mt-0.5 size-4 shrink-0" />Every draft is kept in Dot&apos;s history, and you can ask her in the team chat too.</p>
    </Panel>
  );
}

/* ------------------------------------------------------------ hours and rules */

function Rules({ e, siteId, business, initial, canEdit }: { e: Employee; siteId: string; business: string; initial: ReceptionSettings; canEdit: boolean }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>("idle");
  const set = (patch: Partial<ReceptionSettings>) => { setS((v) => ({ ...v, ...patch })); setState("idle"); };
  const setDay = (i: number, patch: Partial<ReceptionSettings["hours"][number]>) => set({ hours: s.hours.map((d, j) => (j === i ? { ...d, ...patch } : d)) });

  async function save() {
    setState("saving");
    const r = await saveReception(siteId, s);
    if (r.ok) { setS(r.settings); setState("saved"); setEditing(false); router.refresh(); } else setState(r.error);
  }

  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[16px] font-semibold"><Clock className="size-4.5" style={{ color: e.colors.rim }} />Your hours and rules</p>
          <p className="mt-0.5 text-[13.5px] text-ink-3">{hoursText(s)}. {s.autoFaq ? "Simple questions may be answered on their own." : "Every reply waits for your approval."}</p>
        </div>
        {!editing && canEdit && (
          <button type="button" onClick={() => setEditing(true)} className="rounded-full bg-soft px-4 py-1.5 text-[13.5px] font-semibold transition hover:bg-line">Change</button>
        )}
      </div>
      {state === "saved" && !editing && <p className="mt-2 text-[13px] font-medium text-emerald-700">Saved. Dot will follow these from now on.</p>}

      {editing && (
        <div className="mt-4 space-y-5">
          <div>
            <p className="text-[13.5px] font-semibold">Work hours</p>
            <div className="mt-2 divide-y divide-line rounded-2xl ring-1 ring-line">
              {DAYS.map((day, i) => {
                const d = s.hours[i];
                return (
                  <div key={day} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5">
                    <label className="flex w-36 items-center gap-2.5 text-[14px]">
                      <Toggle on={d.open} onChange={(v) => setDay(i, { open: v })} e={e} label={`Open on ${day}`} />{day}
                    </label>
                    {d.open ? (
                      <span className="flex items-center gap-2 text-[13.5px]">
                        <input type="time" value={d.from} onChange={(x) => setDay(i, { from: x.target.value })} aria-label={`${day} opens`} className="rounded-lg border border-line bg-panel px-2 py-1" />
                        <span className="text-ink-3">to</span>
                        <input type="time" value={d.to} onChange={(x) => setDay(i, { to: x.target.value })} aria-label={`${day} closes`} className="rounded-lg border border-line bg-panel px-2 py-1" />
                      </span>
                    ) : <span className="text-[13.5px] text-ink-3">Closed</span>}
                  </div>
                );
              })}
            </div>
            <Link href="/app/calendar" className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline" style={{ color: e.colors.rim }}>
              <CalendarDays className="size-4" />Closed, busy or different hours on a certain day? Set it in the calendar
            </Link>
          </div>

          <Field label="Missed call during work hours" hint="Sent when you can't pick up. {business} becomes your business name.">
            <textarea value={s.inHours} onChange={(x) => set({ inHours: x.target.value })} maxLength={TEMPLATE_MAX} rows={3} className={inputCls} />
            <p className="mt-1 text-[12px] text-ink-3">{fillTemplate(s.inHours, business).length} characters</p>
          </Field>
          <Field label="Missed call out of hours" hint="Sent when you're closed.">
            <textarea value={s.afterHours} onChange={(x) => set({ afterHours: x.target.value })} maxLength={TEMPLATE_MAX} rows={3} className={inputCls} />
            <p className="mt-1 text-[12px] text-ink-3">{fillTemplate(s.afterHours, business).length} characters</p>
          </Field>

          <Field label="What Dot asks" hint="Two or three short questions, so you know the job before you call back.">
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <input key={i} value={s.questions[i] ?? ""} maxLength={QUESTION_MAX} aria-label={`Question ${i + 1}`} className={inputCls}
                  placeholder={i === 2 ? "A third question (optional)" : "A question"}
                  onChange={(x) => { const q = [...s.questions]; q[i] = x.target.value; set({ questions: q.slice(0, 3) }); }} />
              ))}
            </div>
          </Field>

          <div className="space-y-3 rounded-2xl bg-soft/70 p-4">
            <label className="flex items-start gap-3">
              <Toggle on={s.autoFaq} onChange={(v) => set({ autoFaq: v })} e={e} label="Answer simple questions on her own" />
              <span>
                <span className="block text-[14px] font-semibold">Answer simple questions on her own</span>
                <span className="block text-[12.5px] leading-snug text-ink-3">Things like opening hours or parking, straight from your website. Off means every reply waits for you. This only takes effect once a phone line is connected.</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <Toggle on={s.handoff} onChange={(v) => set({ handoff: v })} e={e} label="Hand ready jobs to Bruno" />
              <span>
                <span className="block text-[14px] font-semibold">Hand ready jobs to Bruno</span>
                <span className="block text-[12.5px] leading-snug text-ink-3">When Dot has a name, postcode and job, she passes a one-line summary to Bruno to book in.</span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={save} disabled={state === "saving"}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[14px] font-semibold text-white disabled:opacity-60" style={{ background: `linear-gradient(180deg, ${e.colors.from}, ${e.colors.to})` }}>
              <Check className="size-4" />{state === "saving" ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => { setS(initial); setEditing(false); setState("idle"); }} className="rounded-full px-4 py-2 text-[14px] font-semibold text-ink-2 hover:bg-soft">Cancel</button>
            {state !== "idle" && state !== "saving" && state !== "saved" && <p className="text-[13px] text-red-700">{state}</p>}
          </div>
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------ what Dot will connect to */

function Connections({ e }: { e: Employee }) {
  return (
    <Panel className="p-5">
      <div className="flex items-start gap-3">
        <EmployeeAvatar id="dot" still className="size-12" />
        <div>
          <p className="text-[16px] font-semibold">Coming soon: Dot on your phone line</p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-ink-3">Dot can&apos;t answer your phone or send texts yet. For now she drafts every reply here and in the team chat, and you send it from your own phone.</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {CHANNELS.map((c) => (
          <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-soft/60 p-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg [&>svg]:size-4" style={{ background: e.colors.soft, color: e.colors.face }}>{CHANNEL_ICON[c.id] ?? <PhoneCall />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold">{c.label}</span>
              <span className="block text-[12.5px] leading-snug text-ink-3">{c.note}</span>
            </span>
            <Soon />
          </li>
        ))}
        <li className="flex items-start gap-3 rounded-2xl bg-soft/60 p-3 sm:col-span-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: e.colors.soft, color: e.colors.face }}><CalendarDays className="size-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold">Booking appointments into your calendar</span>
            <span className="block text-[12.5px] leading-snug text-ink-3">Offers real free times and puts the one they pick in your calendar. The calendar is ready now, and Dot already reads your closed and busy days.</span>
            <Link href="/app/calendar" className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline" style={{ color: e.colors.rim }}>Open the calendar</Link>
            <span className="mt-1.5 flex flex-wrap gap-1">{CALENDARS.map((c) => <span key={c} translate="no" className="rounded-full bg-panel px-2 py-0.5 text-[11.5px] font-medium text-ink-2 ring-1 ring-line">{c}</span>)}</span>
          </span>
          <Soon />
        </li>
      </ul>
    </Panel>
  );
}

/* ------------------------------------------------------------ small parts */

function Soon() {
  return <span className="shrink-0 rounded-full bg-panel px-2 py-0.5 text-[11px] font-semibold text-ink-3 ring-1 ring-line">Coming soon</span>;
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[22px] bg-panel shadow-card ring-1 ring-line", className)}>{children}</div>;
}

function Toggle({ on, onChange, e, label }: { on: boolean; onChange: (v: boolean) => void; e: Employee; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={(x) => { x.preventDefault(); onChange(!on); }}
      className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition" style={{ background: on ? e.colors.rim : "#d4d4d8" }}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "start-[22px]" : "start-0.5")} />
    </button>
  );
}
