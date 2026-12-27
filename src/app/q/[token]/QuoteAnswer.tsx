"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, CreditCard, Landmark } from "lucide-react";
import { answerQuote } from "@/app/actions/quotes";

/** Accept (with a name, and optionally a preferred date and a note) or decline. */
export function QuoteAnswer({ token, color, firstName, hasDeposit }: { token: string; color: string; firstName: string; hasDeposit: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "accept" | "decline">("idle");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const send = (action: "accept" | "decline") => start(async () => {
    setError("");
    const r = await answerQuote(token, action, name, date, note);
    if (!r.ok) return setError(r.error);
    router.refresh();
  });
  const field = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[16px] outline-none transition focus:border-slate-400";

  if (mode === "idle") return (
    <div className="space-y-2">
      <button type="button" onClick={() => setMode("accept")} className="h-14 w-full rounded-2xl text-[17px] font-semibold text-white shadow-[0_12px_30px_-12px_var(--brand)] transition active:scale-[.99]" style={{ background: color }}>Accept quote</button>
      <button type="button" onClick={() => setMode("decline")} className="h-11 w-full rounded-2xl text-[14.5px] font-medium text-slate-500 hover:text-slate-800">No thanks</button>
    </div>
  );
  if (mode === "decline") return (
    <div className="space-y-3">
      <label className="block text-[14px] font-medium">Anything you&apos;d like them to know? <span className="font-normal text-slate-400">(optional)</span>
        <textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1.5`} placeholder="Found someone closer, the timing doesn't work…" /></label>
      {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}
      <button type="button" disabled={pending} onClick={() => send("decline")} className="h-12 w-full rounded-2xl bg-slate-900 text-[15px] font-semibold text-white disabled:opacity-60">{pending ? "Sending…" : "Decline quote"}</button>
      <button type="button" onClick={() => setMode("idle")} className="h-10 w-full text-[14px] text-slate-500">Back</button>
    </div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); send("accept"); }} className="space-y-3">
      <label className="block text-[14px] font-medium">Your name
        <input autoFocus required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={`${field} mt-1.5`} placeholder={firstName} autoComplete="name" /></label>
      <label className="block text-[14px] font-medium">When suits you? <span className="font-normal text-slate-400">(optional)</span>
        <input maxLength={80} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1.5`} placeholder="Weekday mornings, or from 12 March" /></label>
      <label className="block text-[14px] font-medium">A note <span className="font-normal text-slate-400">(optional)</span>
        <textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1.5`} /></label>
      {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}
      <button type="submit" disabled={pending} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold text-white disabled:opacity-60" style={{ background: color }}>
        {pending ? "Accepting…" : <><Check className="size-5" />Accept{hasDeposit ? " and see how to pay" : ""}</>}
      </button>
      <p className="text-center text-[12.5px] text-slate-400">By accepting you agree to the price above.</p>
      <button type="button" onClick={() => setMode("idle")} className="h-10 w-full text-[14px] text-slate-500">Back</button>
    </form>
  );
}

/** How to pay the deposit: the business's own payment link and/or bank details, with copy buttons. */
export function PayDeposit({ amount, reference, pay, color }: { amount: string; reference: string; pay: { link: string; accountName: string; sortCode: string; accountNumber: string }; color: string }) {
  const [copied, setCopied] = useState("");
  const copy = async (k: string, v: string) => { await navigator.clipboard.writeText(v).catch(() => {}); setCopied(k); setTimeout(() => setCopied(""), 1500); };
  const bank = pay.sortCode && pay.accountNumber;
  if (!pay.link && !bank) return <p className="rounded-2xl bg-slate-100 p-4 text-[14.5px]">Pay the {amount} deposit to book. They&apos;ll send you the details.</p>;
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <p className="text-[15px] font-semibold">Pay your {amount} deposit to book</p>
      {pay.link && (
        <a href={pay.link} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-white" style={{ background: color }}>
          <CreditCard className="size-4" />Pay {amount} now</a>
      )}
      {bank && (
        <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-[14px]">
          <p className="mb-1 flex items-center gap-2 text-[13px] font-medium text-slate-500"><Landmark className="size-4" />{pay.link ? "Or pay by bank transfer" : "Pay by bank transfer"}</p>
          {([["Name", pay.accountName], ["Sort code", pay.sortCode], ["Account", pay.accountNumber], ["Reference", reference]] as const).filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3">
              <span className="text-slate-500">{k}</span>
              <button type="button" onClick={() => copy(k, v)} className="inline-flex items-center gap-1.5 font-semibold tabular-nums">{v}{copied === k ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5 text-slate-400" />}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
