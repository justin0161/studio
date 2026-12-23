"use client";
import { useState, useTransition } from "react";
import { Check, Inbox, Loader2, Mail, MailPlus } from "lucide-react";
import { saveLeadDelivery } from "@/app/actions/leads";
import { sendsEmail, type LeadDelivery as Delivery } from "@/lib/mail/lead-email";
import { cn } from "@/lib/utils";

const CHOICES: { id: Delivery; label: string; text: string; icon: typeof Inbox }[] = [
  { id: "dashboard", label: "Here in Maxxe", text: "Messages land in this inbox.", icon: Inbox },
  { id: "email", label: "My email", text: "Sent to your email. A copy is kept here.", icon: Mail },
  { id: "both", label: "Both", text: "In this inbox and in your email.", icon: MailPlus },
];

/** Where the contact form's messages go, for the website picked in the switcher. */
export function LeadDelivery({ siteId, initial, initialEmail, ready, canEdit }: { siteId: string; initial: Delivery; initialEmail: string; ready: boolean; canEdit: boolean }) {
  const [delivery, setDelivery] = useState<Delivery>(initial);
  const [email, setEmail] = useState(initialEmail);
  const [saved, setSaved] = useState<{ delivery: Delivery; email: string }>({ delivery: initial, email: initialEmail });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const dirty = delivery !== saved.delivery || (sendsEmail(delivery) && email.trim() !== saved.email);

  const save = () => start(async () => {
    setError("");
    const r = await saveLeadDelivery(siteId, delivery, email);
    if (!r.ok) { setError(r.error); return; }
    setSaved({ delivery, email: email.trim() });
  });

  return (
    <section className="mb-6 rounded-[22px] bg-panel p-4 shadow-card ring-1 ring-line sm:p-5">
      <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Where should messages go?</h2>
      <p className="mt-0.5 text-[13px] text-ink-3">When someone fills in the contact form on your website.</p>
      <div role="radiogroup" aria-label="Where messages go" className="mt-4 grid grid-cols-3 gap-2">
        {CHOICES.map((c) => {
          const on = delivery === c.id;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} disabled={!canEdit} onClick={() => setDelivery(c.id)}
              className={cn("flex flex-col items-center gap-2 rounded-2xl p-3 text-center ring-1 ring-inset transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:items-start sm:gap-3 sm:p-3.5 sm:text-start",
                on ? "bg-accent-soft/60 ring-accent/45" : "ring-line hover:bg-soft")}>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", on ? "bg-accent text-white" : "bg-soft text-ink-3")}><c.icon className="size-[18px]" /></span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-tight sm:text-[14px]">{c.label}</span>
                <span className="mt-0.5 hidden text-[12.5px] leading-snug text-ink-3 sm:block">{c.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      {/* On a phone the cards are short, so the chosen one is explained underneath. */}
      <p className="mt-2.5 text-[12.5px] text-ink-3 sm:hidden">{CHOICES.find((c) => c.id === delivery)?.text}</p>
      {sendsEmail(delivery) && (
        <label className="mt-4 block">
          <span className="text-[13px] font-medium text-ink-2">Send them to</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!canEdit} placeholder="you@yourbusiness.co.uk" autoComplete="email"
            className="mt-1.5 h-11 w-full rounded-xl bg-soft px-3.5 text-[14px] outline-none ring-1 ring-inset ring-line focus:ring-2 focus:ring-accent sm:max-w-sm" />
        </label>
      )}
      {sendsEmail(delivery) && !ready && (
        <p className="mt-3 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">Sending to email is coming soon. Your choice is saved, and until it&apos;s switched on every message still lands here.</p>
      )}
      {canEdit && (
        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={save} disabled={!dirty || pending}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50">
            {pending && <Loader2 className="size-4 animate-spin" />}Save
          </button>
          {!dirty && !pending && saved.delivery === delivery && <span className="inline-flex items-center gap-1 text-[13px] text-ink-3"><Check className="size-4 text-good" />Saved</span>}
          {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
        </div>
      )}
    </section>
  );
}
