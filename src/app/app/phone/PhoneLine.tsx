"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, MessageSquare, Phone, PhoneMissed, ShieldAlert } from "lucide-react";
import { connectPhoneLine, disconnectPhoneLine, updatePhoneLine } from "@/app/actions/phone";
import { CANCEL_FORWARDING, forwardingCodes, prettyUk } from "@/lib/phone/numbers";
import { cn, timeAgo } from "@/lib/utils";

export type PhoneThread = {
  id: string; caller: string; lastAt: string;
  state: { bucket?: string | null; done?: boolean; lead?: { name?: string; postcode?: string; need?: string } };
  messages: { direction: "in" | "out"; kind: "call" | "sms"; body: string; status: string; at: string }[];
};
type Line = { business: string; dot: string; status: string; autoReply: boolean };
type Props = { siteId: string | null; siteName: string; ready: boolean; admin: boolean; canEdit: boolean; line: Line | null; threads: PhoneThread[] };

const card = "rounded-[22px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6";
const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold transition disabled:opacity-60";

export function PhoneLine({ siteId, siteName, ready, admin, canEdit, line, threads }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [number, setNumber] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(threads[0]?.id ?? null);

  if (!siteId) return <div className={cn(card, "mt-6 text-[14.5px] text-ink-2")}>Make your website first, then come back to connect Dot&apos;s phone line.</div>;

  const run = (f: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    setError("");
    const r = await f();
    if (!r.ok) setError(r.error ?? "Something went wrong.");
    else router.refresh();
  });

  // Not switched on for the platform yet: say so plainly.
  if (!ready && !line) {
    return (
      <div className="mt-6 space-y-4">
        <HowItWorks />
        <div className={card}>
          <p className="text-[15px] font-semibold">Coming soon</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-3">Phone lines aren&apos;t switched on for Maxxe yet. Until then, paste any customer&apos;s message into <Link href="/app/staff/dot" className="font-medium text-ink underline underline-offset-2">Dot&apos;s chat</Link> and she&apos;ll write the reply for you.</p>
          {admin && (
            <div className="mt-4 rounded-xl bg-soft p-4 text-[13px] leading-relaxed text-ink-2">
              <p className="font-semibold text-ink">For the Maxxe team</p>
              <p className="mt-1">Add these in the hosting provider&apos;s environment settings (never in the code): <code>TWILIO_ACCOUNT_SID</code>, <code>TWILIO_AUTH_TOKEN</code>, and for UK numbers <code>TWILIO_ADDRESS_SID</code> and <code>TWILIO_BUNDLE_SID</code> from an approved UK regulatory bundle. The server key (<code>SUPABASE_SECRET_KEY</code>) must be set too.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!line) {
    return (
      <div className="mt-6 space-y-4">
        <HowItWorks />
        <form className={card} onSubmit={(e) => { e.preventDefault(); run(() => connectPhoneLine(siteId, number)); }}>
          <label htmlFor="biz" className="text-[15px] font-semibold">Your business phone number</label>
          <p className="mt-1 text-[13.5px] text-ink-3">The number customers call now. We&apos;ll give {siteName} its own Dot number to forward missed calls to, and text you here when something needs you.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input id="biz" inputMode="tel" autoComplete="tel" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="07700 900123" disabled={!canEdit || pending}
              className="h-11 flex-1 rounded-xl bg-panel px-3.5 text-[15px] ring-1 ring-line outline-none focus:ring-2 focus:ring-ink" />
            <button disabled={!canEdit || pending || number.trim().length < 10} className={cn(btn, "h-11 bg-ink text-on-ink hover:bg-ink-hover")}>{pending ? "Setting up…" : "Get my Dot number"}</button>
          </div>
          {error && <p role="alert" className="mt-3 text-[13px] font-medium text-bad">{error}</p>}
          <p className="mt-3 text-[12px] text-ink-3">Texts to and from customers are standard UK texts. Dot never quotes prices, confirms bookings or gives advice.</p>
        </form>
      </div>
    );
  }

  const paused = line.status === "paused";
  return (
    <div className="mt-6 space-y-4">
      {/* The number, and whether Dot is answering */}
      <section className={cn(card, "flex flex-col gap-5 sm:flex-row sm:items-center")}>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-ink-3">{siteName}&apos;s Dot number</p>
          <p className="mt-1 flex items-center gap-2 text-[28px] font-semibold tabular-nums tracking-[-0.02em]">{prettyUk(line.dot)}<CopyBtn text={prettyUk(line.dot)} /></p>
          <p className="mt-1 flex items-center gap-2 text-[13px] text-ink-3">
            <span className={cn("size-2 rounded-full", paused ? "bg-ink-3" : "bg-good")} />{paused ? "Paused: Dot isn't answering" : "Dot is answering"} · alerts go to {prettyUk(line.business)}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-col gap-2 sm:items-end">
            <Toggle on={line.autoReply} disabled={pending} label="Dot replies by herself" hint={line.autoReply ? "Texts go out straight away" : "Replies wait in the list below"} onChange={(v) => run(() => updatePhoneLine(siteId, { autoReply: v }))} />
            <button onClick={() => run(() => updatePhoneLine(siteId, { paused: !paused }))} disabled={pending} className="text-[12.5px] font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">{paused ? "Switch Dot back on" : "Pause Dot"}</button>
          </div>
        )}
      </section>
      {error && <p role="alert" className="text-[13px] font-medium text-bad">{error}</p>}

      {/* Forwarding: the one thing the owner has to do */}
      <section className={card}>
        <h2 className="text-[16px] font-semibold">Send your missed calls to Dot</h2>
        <p className="mt-1 text-[13.5px] text-ink-3">On your business mobile, dial each code and press call. Your phone still rings as normal; Dot only gets the calls you don&apos;t answer.</p>
        <ul className="mt-4 divide-y divide-line rounded-xl ring-1 ring-line">
          {forwardingCodes(line.dot).map((c) => (
            <li key={c.code} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
              <span className="basis-full text-[13.5px] text-ink-2 sm:flex-1 sm:basis-auto">{c.when}</span>
              <code className="rounded-lg bg-soft px-2.5 py-1 text-[13.5px] font-semibold tabular-nums">{c.code}</code>
              <CopyBtn text={c.code} />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">These work on EE, O2, Vodafone and Three. On a landline or VoIP phone, ask your provider to divert unanswered calls to {prettyUk(line.dot)}. To stop forwarding, dial <code className="font-semibold">{CANCEL_FORWARDING}</code>.</p>
        <p className="mt-3 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-2"><strong className="font-semibold text-ink">Test it:</strong> call your business number from another phone and let it ring out. You should get Dot&apos;s text within a few seconds.</p>
      </section>

      {/* Every conversation */}
      <section className={card}>
        <h2 className="text-[16px] font-semibold">Conversations</h2>
        {!threads.length ? (
          <p className="mt-2 text-[13.5px] text-ink-3">No missed calls yet. When one comes in, you&apos;ll see Dot&apos;s whole conversation here, and the enquiry lands in your <Link href="/app/leads" className="font-medium text-ink underline underline-offset-2">Enquiries</Link>.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {threads.map((t) => {
              const l = t.state.lead ?? {};
              const urgent = t.state.bucket === "EMERGENCY";
              return (
                <li key={t.id} className="py-1">
                  <button onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start transition hover:bg-soft">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", urgent ? "bg-bad-soft text-bad" : "bg-soft text-ink-2")}>{urgent ? <ShieldAlert className="size-4" /> : <PhoneMissed className="size-4" />}</span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14px] font-semibold">{l.name || prettyUk(t.caller)}{urgent && <span className="ms-2 rounded-full bg-bad px-1.5 py-px text-[10.5px] font-semibold text-white">Urgent</span>}</span>
                      <span className="block truncate text-[12.5px] text-ink-3">{[l.need, l.postcode].filter(Boolean).join(" · ") || "Missed call"}{t.state.done ? " · Ready for you to call back" : ""}</span>
                    </span>
                    <span className="shrink-0 text-[12px] text-ink-3">{timeAgo(t.lastAt)}</span>
                  </button>
                  {open === t.id && (
                    <div className="mb-3 ms-12 space-y-2 rounded-2xl bg-soft/60 p-3">
                      {t.messages.map((m, i) => m.kind === "call"
                        ? <p key={i} className="flex items-center gap-1.5 text-[12px] text-ink-3"><Phone className="size-3.5" />Missed call · {timeAgo(m.at)}</p>
                        : (
                          <div key={i} className={cn("flex", m.direction === "out" && "justify-end")}>
                            <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug", m.direction === "out" ? "bg-accent text-white" : "bg-panel ring-1 ring-line")}>
                              {m.body}
                              {m.status !== "sent" && <span className="mt-1 block text-[11px] opacity-80">{m.status === "draft" ? "Not sent (Dot replies by herself is off)" : "Didn't send"}</span>}
                            </p>
                          </div>
                        ))}
                      <a href={`tel:${t.caller}`} className={cn(btn, "mt-1 h-9 bg-ink text-[13px] text-on-ink hover:bg-ink-hover")}><Phone className="size-3.5" />Call {l.name?.split(" ")[0] || "them"} back</a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {canEdit && (
        <p className="text-center text-[12.5px] text-ink-3">
          <button onClick={() => { if (confirm("Disconnect Dot's number? Customers who text it won't get replies.")) run(() => disconnectPhoneLine(siteId)); }} disabled={pending} className="font-medium underline-offset-2 hover:text-bad hover:underline">Disconnect this number</button>
        </p>
      )}
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { icon: PhoneMissed, t: "You miss a call", d: "Busy with a customer, driving or closed." },
    { icon: MessageSquare, t: "Dot texts them in seconds", d: "Asks what they need, one question at a time, and says someone will get back to them soon." },
    { icon: Phone, t: "You call back, ready", d: "The details land in Enquiries, and you get a text when it's urgent or ready." },
  ];
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s.t} className="rounded-[20px] bg-panel p-4 shadow-card ring-1 ring-line">
          <span className="flex items-center gap-2 text-[12px] font-semibold text-ink-3"><span className="grid size-6 place-items-center rounded-full bg-soft text-ink">{i + 1}</span><s.icon className="size-4" /></span>
          <p className="mt-2.5 text-[14.5px] font-semibold">{s.t}</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-3">{s.d}</p>
        </li>
      ))}
    </ol>
  );
}

function Toggle({ on, label, hint, disabled, onChange }: { on: boolean; label: string; hint: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex items-center gap-3 text-start">
      <span className="leading-tight"><span className="block text-[13.5px] font-semibold">{label}</span><span className="block text-[12px] text-ink-3">{hint}</span></span>
      <span className={cn("relative h-6 w-10 shrink-0 rounded-full transition", on ? "bg-good" : "bg-line-2")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "start-[18px]" : "start-0.5")} /></span>
    </button>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${text}`} onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
      className="grid size-8 place-items-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink">
      {done ? <Check className="size-4 text-good" /> : <Copy className="size-4" />}
    </button>
  );
}
