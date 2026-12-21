"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Crown, Loader2, RotateCcw, Sparkles } from "lucide-react";
import type { WriteField } from "@/lib/studio/tools";
import { cn } from "@/lib/utils";

const input = "w-full rounded-xl border border-line bg-panel px-3.5 text-[14px] text-ink outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-4 focus:ring-ink/5";

/** A short form, then one finished piece of writing to copy or change. */
export function WriteTool({ tool, fields, cta, color, live, unlocked, canEdit }: { tool: string; fields: WriteField[]; cta: string; color: string; live: boolean; unlocked: boolean; canEdit: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.filter((f) => f.options).map((f) => [f.id, f.options![0]])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [out, setOut] = useState<{ title: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const missing = fields.filter((f) => f.required && (values[f.id] ?? "").trim().length < 2);

  async function run() {
    if (busy || missing.length) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/studio/write", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tool, values }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Something went wrong. Please try again."); return; }
      setOut({ title: j.title, text: j.text });
    } catch { setError("You seem to be offline. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  async function copy() {
    if (!out) return;
    try { await navigator.clipboard.writeText(out.text); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  }

  const blocked = !unlocked ? (
    <p className="flex flex-wrap items-center gap-2 rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">AI writing is part of the Business plan.
      <Link href="/app/billing" className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline"><Crown className="size-4" />See plans</Link></p>
  ) : !live ? (
    <p className="rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">AI writing is coming soon. You can fill in the form now; the button switches on as soon as it&apos;s ready.</p>
  ) : !canEdit ? <p className="rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">You have view-only access to this workspace.</p> : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
        <div className="grid gap-4">
          {fields.map((f) => (
            <label key={f.id} className="block">
              <span className="text-[13px] font-semibold">{f.label}{f.required && <span className="text-ink-3"> *</span>}</span>
              {f.options ? (
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {f.options.map((o) => (
                    <button key={o} type="button" onClick={() => setValues((v) => ({ ...v, [f.id]: o }))} aria-pressed={values[f.id] === o}
                      className={cn("h-9 rounded-full px-3.5 text-[13px] font-medium transition", values[f.id] === o ? "bg-ink text-on-ink" : "bg-soft text-ink-2 ring-1 ring-inset ring-line hover:text-ink")}>{o}</button>
                  ))}
                </span>
              ) : f.long ? (
                <textarea value={values[f.id] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))} placeholder={f.hint} rows={4} maxLength={3000} className={cn(input, "mt-1.5 resize-y py-2.5")} />
              ) : (
                <input value={values[f.id] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))} placeholder={f.hint} maxLength={200} className={cn(input, "mt-1.5 h-11")} />
              )}
            </label>
          ))}
        </div>
        <div className="mt-5 grid gap-3">
          {blocked}
          <button type="submit" disabled={busy || !!blocked || missing.length > 0}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50" style={{ background: color }}>
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}{busy ? "Writing…" : out ? "Write it again" : cta}
          </button>
          {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
        </div>
      </form>

      <section aria-label="Result" aria-live="polite" className="flex min-h-[320px] flex-col rounded-[24px] bg-panel shadow-card ring-1 ring-line">
        {out ? (
          <>
            <header className="flex items-center gap-2 border-b border-line px-5 py-3.5">
              <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{out.title}</p>
              <button type="button" onClick={() => setOut(null)} title="Start again" aria-label="Start again" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><RotateCcw className="size-4" /></button>
              <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-on-ink">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy"}</button>
            </header>
            <textarea value={out.text} onChange={(e) => setOut({ ...out, text: e.target.value })} aria-label="Your text, ready to edit"
              className="min-h-[420px] flex-1 resize-none rounded-b-[24px] bg-transparent px-5 py-4 text-[14.5px] leading-relaxed text-ink outline-none" />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl" style={{ background: `${color}1f`, color }}>{busy ? <Loader2 className="size-6 animate-spin" /> : <Sparkles className="size-6" />}</span>
            <p className="text-[15px] font-semibold">{busy ? "Writing it now…" : "Your finished text appears here"}</p>
            <p className="max-w-xs text-[13px] text-ink-3">{busy ? "This usually takes under a minute." : "Fill in what you know. Anything missing is left as a [gap] for you to fill in, so nothing is made up."}</p>
          </div>
        )}
      </section>
    </div>
  );
}
