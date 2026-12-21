"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Alert, Input, Label, Select, Textarea } from "@/components/ui";
import { submitSalesEnquiry } from "@/app/actions/sales";

export function EnquiryForm({ email }: { email: string }) {
  const [v, setV] = useState({ name: "", email, company: "", websites: "", message: "", website: "" });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  if (sent) {
    return (
      <div className="rounded-3xl border border-line bg-white p-8 text-center shadow-card">
        <CheckCircle2 className="mx-auto size-10 text-accent" />
        <p className="mt-4 text-xl font-semibold tracking-[-0.02em]">Thanks, your enquiry is in.</p>
        <p className="mt-2 text-[15px] text-ink-2">We&apos;ll reply to the email address you gave us.</p>
      </div>
    );
  }

  return (
    <form
      className="relative space-y-5 rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await submitSalesEnquiry(v);
          if (r.ok) setSent(true); else setError(r.error);
        });
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div><Label htmlFor="enq-name">Your name</Label><Input id="enq-name" required maxLength={100} autoComplete="name" value={v.name} onChange={set("name")} /></div>
        <div><Label htmlFor="enq-email">Email</Label><Input id="enq-email" type="email" required maxLength={200} autoComplete="email" value={v.email} onChange={set("email")} /></div>
        <div><Label htmlFor="enq-company">Company <span className="font-normal text-ink-3">(optional)</span></Label><Input id="enq-company" maxLength={120} autoComplete="organization" value={v.company} onChange={set("company")} /></div>
        <div>
          <Label htmlFor="enq-sites">How many websites?</Label>
          <Select id="enq-sites" value={v.websites} onChange={set("websites")}>
            <option value="">Not sure yet</option>
            {["Up to 30", "30 to 100", "100 to 500", "More than 500"].map((o) => <option key={o} value={o}>{o}</option>)}
          </Select>
        </div>
      </div>
      <div><Label htmlFor="enq-msg">What do you need?</Label><Textarea id="enq-msg" required minLength={10} maxLength={3000} rows={5} placeholder="Tell us about your business, your websites and anything you'd like Work Office App to do for you." value={v.message} onChange={set("message")} /></div>
      <div aria-hidden className="absolute -start-[9999px] h-0 overflow-hidden">
        <label htmlFor="enq-website">Leave this empty</label><input id="enq-website" tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
      </div>
      {error && <Alert tone="bad">{error}</Alert>}
      <button type="submit" disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-60 sm:w-auto">
        {pending && <Loader2 className="size-4 animate-spin" />}Send enquiry
      </button>
    </form>
  );
}
